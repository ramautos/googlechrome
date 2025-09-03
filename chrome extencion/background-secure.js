// background-secure.js - Service Worker seguro con mejores prácticas
importScripts('config.js');

// Rate limiting
const rateLimiter = {
    requests: new Map(),
    isAllowed: function(key) {
        const now = Date.now();
        const windowStart = now - 60000; // 1 minuto
        
        if (!this.requests.has(key)) {
            this.requests.set(key, []);
        }
        
        const requests = this.requests.get(key).filter(time => time > windowStart);
        this.requests.set(key, requests);
        
        const config = getConfig();
        return requests.length < config.RATE_LIMIT;
    },
    
    addRequest: function(key) {
        if (!this.requests.has(key)) {
            this.requests.set(key, []);
        }
        this.requests.get(key).push(Date.now());
    }
};

// Logging seguro (sin datos sensibles)
function secureLog(level, message, context = {}) {
    // En producción, solo log errores críticos
    const isProduction = !chrome.runtime.getURL('').includes('localhost');
    
    if (isProduction && level !== 'error') return;
    
    // Sanitizar contexto para no exponer datos sensibles
    const sanitizedContext = {
        action: context.action || 'unknown',
        success: context.success || false,
        duration: context.duration || 0,
        timestamp: new Date().toISOString()
    };
    
    console[level](`[CRM-${level.toUpperCase()}] ${message}`, sanitizedContext);
}

// Manejador principal de mensajes
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    secureLog('info', 'Message received', { action: request.tipo });
    
    if (request.tipo === 'webhook') {
        handleWebhookRequest(request, sender, sendResponse);
        return true; // Mantener canal abierto
    }
    
    if (request.tipo === 'getConfig') {
        sendResponse({ config: getConfig() });
        return false;
    }
    
    secureLog('warn', 'Unsupported message type', { type: request.tipo });
    sendResponse({
        success: false,
        error: 'Tipo de mensaje no soportado'
    });
    
    return false;
});

// Manejador de webhook con seguridad mejorada
async function handleWebhookRequest(request, sender, sendResponse) {
    const startTime = Date.now();
    const tabId = sender.tab?.id || 'unknown';
    
    try {
        // 1. Rate limiting por tab
        if (!rateLimiter.isAllowed(tabId)) {
            throw new Error('Rate limit excedido. Intenta de nuevo en un minuto.');
        }
        
        // 2. Validar y sanitizar datos
        const sanitizedData = sanitizeInput(request.datos);
        if (!sanitizedData.accion) {
            throw new Error('Datos de solicitud incompletos o inválidos');
        }
        
        // 3. Obtener URL de webhook desde storage (no hardcodeada)
        const webhookUrl = await getWebhookUrl();
        if (!validateWebhookUrl(webhookUrl)) {
            throw new Error('URL de webhook inválida o no configurada');
        }
        
        // 4. Agregar request al rate limiter
        rateLimiter.addRequest(tabId);
        
        // 5. Realizar request con retry logic
        const result = await performWebhookRequest(webhookUrl, sanitizedData);
        
        const duration = Date.now() - startTime;
        secureLog('info', 'Webhook completed successfully', { 
            action: sanitizedData.accion,
            success: true,
            duration
        });
        
        sendResponse({
            success: true,
            data: result.data,
            timestamp: new Date().toISOString(),
            metadata: {
                duration,
                streaming: result.streaming || false
            }
        });
        
    } catch (error) {
        const duration = Date.now() - startTime;
        secureLog('error', 'Webhook failed', { 
            action: request.datos?.accion || 'unknown',
            success: false,
            duration,
            error: error.message
        });
        
        sendResponse({
            success: false,
            error: getErrorMessage(error),
            timestamp: new Date().toISOString(),
            metadata: { duration }
        });
    }
}

// Obtener URL de webhook desde storage
async function getWebhookUrl() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['webhookUrl'], (result) => {
            resolve(result.webhookUrl || getConfig().WEBHOOK_URL);
        });
    });
}

// Realizar request con retry logic
async function performWebhookRequest(url, data) {
    const config = getConfig();
    let lastError;
    
    for (let attempt = 1; attempt <= config.MAX_RETRIES; attempt++) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), config.TIMEOUT);
            
            const response = await fetch(url, {
                method: 'POST',
                headers: CONFIG.SECURITY.SECURITY_HEADERS,
                body: JSON.stringify(data),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const responseText = await response.text();
            
            // Validar tamaño de respuesta
            if (responseText.length > CONFIG.SECURITY.MAX_PAYLOAD_SIZE) {
                throw new Error('Respuesta demasiado grande');
            }
            
            return {
                data: responseText || generateDefaultContent(data),
                streaming: false
            };
            
        } catch (error) {
            lastError = error;
            
            if (error.name === 'AbortError') {
                secureLog('warn', `Attempt ${attempt} timed out`);
            } else {
                secureLog('warn', `Attempt ${attempt} failed`, { error: error.message });
            }
            
            // Wait before retry (exponential backoff)
            if (attempt < config.MAX_RETRIES) {
                await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
            }
        }
    }
    
    throw lastError;
}

// Generar contenido por defecto
function generateDefaultContent(data) {
    const safeTitle = escapeHtml(data.titulo_pagina || 'Sin título');
    const safeUrl = escapeHtml(data.url_completa || 'Sin URL');
    const safeAction = escapeHtml(data.accion || 'unknown');
    
    return `
        <div style="padding: 20px; background: #f8f9fa; border-radius: 8px; max-width: 600px;">
            <h3 style="color: #28a745; margin: 0 0 15px 0;">✅ Solicitud Procesada</h3>
            <p style="margin: 10px 0;"><strong>Acción:</strong> ${safeAction}</p>
            <p style="margin: 10px 0;"><strong>Página:</strong> ${safeTitle}</p>
            <p style="margin: 10px 0; word-break: break-all;"><strong>URL:</strong> ${safeUrl}</p>
            <p style="margin: 15px 0 0 0; font-size: 0.9em; color: #6c757d;">
                Procesado: ${new Date().toLocaleString()}
            </p>
        </div>
    `;
}

// Escape HTML para prevenir XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Obtener mensaje de error user-friendly
function getErrorMessage(error) {
    if (error.name === 'AbortError') {
        return 'La solicitud tardó demasiado tiempo. Verifica tu conexión.';
    }
    
    if (error.message.includes('Rate limit')) {
        return 'Demasiadas solicitudes. Espera un minuto antes de intentar de nuevo.';
    }
    
    if (error.message.includes('HTTP')) {
        return 'Error del servidor. Intenta de nuevo más tarde.';
    }
    
    if (error.name === 'TypeError') {
        return 'Error de conexión. Verifica tu internet.';
    }
    
    return 'Error inesperado. Intenta de nuevo.';
}

// Inicialización segura
chrome.runtime.onInstalled.addListener(function(details) {
    if (details.reason === 'install') {
        // Configuración inicial
        chrome.storage.local.set({
            webhookUrl: getConfig().WEBHOOK_URL,
            installDate: new Date().toISOString(),
            version: chrome.runtime.getManifest().version
        });
        
        secureLog('info', 'Extension installed', { version: chrome.runtime.getManifest().version });
    }
});

// Cleanup periódico del rate limiter
setInterval(() => {
    const now = Date.now();
    const oneHourAgo = now - 3600000;
    
    for (const [key, requests] of rateLimiter.requests.entries()) {
        const recentRequests = requests.filter(time => time > oneHourAgo);
        if (recentRequests.length === 0) {
            rateLimiter.requests.delete(key);
        } else {
            rateLimiter.requests.set(key, recentRequests);
        }
    }
}, 300000); // Cada 5 minutos