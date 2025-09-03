// config.js - Configuración centralizada y segura
const CONFIG = {
    // Configuración de producción
    PRODUCTION: {
        WEBHOOK_URL: 'https://ray.cloude.es/webhook/resumenai',
        MAX_RETRIES: 3,
        TIMEOUT: 30000,
        RATE_LIMIT: 10 // requests per minute
    },
    
    // Configuración de desarrollo
    DEVELOPMENT: {
        WEBHOOK_URL: 'http://localhost:3000/webhook/resumenai',
        MAX_RETRIES: 2,
        TIMEOUT: 15000,
        RATE_LIMIT: 20
    },
    
    // Configuración de seguridad
    SECURITY: {
        // Dominios permitidos para webhooks
        ALLOWED_DOMAINS: [
            'ray.cloude.es',
            'cloude.es',
            'localhost:3000'
        ],
        
        // Headers de seguridad
        SECURITY_HEADERS: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'APP-CLOUDE-CRM',
            'X-CRM-Version': '1.0.0'
        },
        
        // Validación de URLs
        URL_VALIDATION: /^https:\/\/(ray\.cloude\.es|.*\.cloude\.es)\/webhook\/[a-zA-Z0-9]+$/,
        
        // Límites de datos
        MAX_PAYLOAD_SIZE: 1024 * 1024, // 1MB
        MAX_URL_LENGTH: 2048,
        MAX_TITLE_LENGTH: 500
    },
    
    // Configuración de UI
    UI: {
        DEFAULT_TIMEOUT_MESSAGE: 'La solicitud está tardando más de lo esperado...',
        DEFAULT_ERROR_MESSAGE: 'Error de conexión. Intenta de nuevo.',
        DEFAULT_SUCCESS_MESSAGE: 'Solicitud procesada exitosamente'
    }
};

// Función para obtener configuración basada en el entorno
function getConfig() {
    const isProduction = !location.hostname.includes('localhost') && 
                        !location.hostname.includes('127.0.0.1');
    
    return isProduction ? CONFIG.PRODUCTION : CONFIG.DEVELOPMENT;
}

// Función para validar URL de webhook
function validateWebhookUrl(url) {
    if (!url || typeof url !== 'string') return false;
    if (url.length > CONFIG.SECURITY.MAX_URL_LENGTH) return false;
    
    return CONFIG.SECURITY.URL_VALIDATION.test(url);
}

// Función para sanitizar datos de entrada
function sanitizeInput(data) {
    if (typeof data !== 'object' || data === null) return {};
    
    const sanitized = {};
    
    // Sanitizar URL
    if (data.url_completa && typeof data.url_completa === 'string') {
        sanitized.url_completa = data.url_completa
            .substring(0, CONFIG.SECURITY.MAX_URL_LENGTH)
            .replace(/<[^>]*>/g, '') // Remover HTML tags
            .trim();
    }
    
    // Sanitizar título
    if (data.titulo_pagina && typeof data.titulo_pagina === 'string') {
        sanitized.titulo_pagina = data.titulo_pagina
            .substring(0, CONFIG.SECURITY.MAX_TITLE_LENGTH)
            .replace(/<[^>]*>/g, '') // Remover HTML tags
            .trim();
    }
    
    // Sanitizar acción
    if (data.accion && ['resumir', 'speech_de_venta'].includes(data.accion)) {
        sanitized.accion = data.accion;
    }
    
    // Agregar timestamp
    sanitized.timestamp = new Date().toISOString();
    
    return sanitized;
}

// Exportar para uso en otros archivos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CONFIG, getConfig, validateWebhookUrl, sanitizeInput };
}