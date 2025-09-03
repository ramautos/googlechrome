// popup.js - Optimized version with better UX and accessibility
console.log('APP CLOUDE CRM - Iniciado');

class PopupController {
    constructor() {
        this.isProcessing = false;
        this.currentModalContent = null;
        this.cacheManager = null;
        this.init();
    }

    async init() {
        this.bindEvents();
        this.setupKeyboardNavigation();
        this.initTooltips();
        
        // Inicializar cache manager
        if (typeof AICacheManager !== 'undefined') {
            this.cacheManager = new AICacheManager();
            console.log('Cache Manager inicializado');
        } else {
            console.warn('AICacheManager no disponible');
        }
    }

    bindEvents() {
        // Botón Resumir Chat
        const resumirBtn = document.getElementById('resumirChatBtn');
        if (resumirBtn) {
            resumirBtn.addEventListener('click', () => this.handleAction('resumir'));
            resumirBtn.addEventListener('keydown', this.handleKeyPress.bind(this));
        }
        
        // Botón Speech
        const speechBtn = document.getElementById('crearSpeechBtn');
        if (speechBtn) {
            speechBtn.addEventListener('click', () => this.handleAction('speech_de_venta'));
            speechBtn.addEventListener('keydown', this.handleKeyPress.bind(this));
        }
        
        // Cerrar modal
        const closeBtn = document.getElementById('closeBtn');
        if (closeBtn) {
            closeBtn.addEventListener('click', this.closeModal.bind(this));
            closeBtn.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.closeModal();
                }
            });
        }

        // Cerrar modal con Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isModalOpen()) {
                this.closeModal();
            }
        });

        // Ocultar configuración
        const configBtn = document.getElementById('configBtn');
        if (configBtn) {
            configBtn.style.display = 'none';
        }
    }

    handleKeyPress(event) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            event.target.click();
        }
    }

    setupKeyboardNavigation() {
        // Trap focus in modal when open
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Tab' && this.isModalOpen()) {
                this.trapFocus(e);
            }
        });
    }

    trapFocus(e) {
        const modal = document.getElementById('modalOverlay');
        const focusableElements = modal.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey && document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
        } else if (!e.shiftKey && document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
        }
    }

    initTooltips() {
        const buttonsWithTooltips = document.querySelectorAll('[aria-describedby]');
        buttonsWithTooltips.forEach(button => {
            button.addEventListener('mouseenter', this.showTooltip.bind(this));
            button.addEventListener('mouseleave', this.hideTooltips.bind(this));
            button.addEventListener('focus', this.showTooltip.bind(this));
            button.addEventListener('blur', this.hideTooltips.bind(this));
        });
    }

    showTooltip(event) {
        const tooltipId = event.target.getAttribute('aria-describedby');
        const tooltip = document.getElementById(tooltipId);
        if (tooltip) {
            tooltip.setAttribute('aria-hidden', 'false');
            tooltip.classList.add('tooltip-visible');
            this.positionTooltip(tooltip, event.target);
        }
    }

    hideTooltips() {
        const tooltips = document.querySelectorAll('.tooltip');
        tooltips.forEach(tooltip => {
            tooltip.setAttribute('aria-hidden', 'true');
            tooltip.classList.remove('tooltip-visible');
        });
    }

    positionTooltip(tooltip, target) {
        const rect = target.getBoundingClientRect();
        tooltip.style.top = `${rect.bottom + 8}px`;
        tooltip.style.left = `${rect.left + (rect.width / 2)}px`;
        tooltip.style.transform = 'translateX(-50%)';
    }

    handleAction(accion) {
        if (this.isProcessing) {
            this.showNotification('Procesando solicitud anterior...', 'info');
            return;
        }

        console.log('Enviando acción:', accion);
        this.showLoading(accion);
        this.setProcessingState(true);
        this.enviarAccion(accion);
    }

    setProcessingState(processing) {
        this.isProcessing = processing;
        const buttons = document.querySelectorAll('.main-btn, .secondary-btn');
        buttons.forEach(btn => {
            btn.disabled = processing;
            btn.classList.toggle('processing', processing);
        });
    }

    showLoading(accion) {
        const loadingOverlay = document.getElementById('loadingOverlay');
        const loadingText = document.querySelector('.loading-text');
        const loadingProgress = document.getElementById('loadingProgress');
        
        if (loadingOverlay && loadingText) {
            loadingText.textContent = accion === 'resumir' ? 'Analizando conversación...' : 'Generando speech...';
            loadingOverlay.setAttribute('aria-hidden', 'false');
            loadingOverlay.style.display = 'flex';
            
            // Inicializar progress para streaming
            if (loadingProgress) {
                loadingProgress.textContent = '0%';
                this.progressInterval = null;
                this.currentProgress = 0;
            }
            
            // Configurar listener de streaming
            this.setupStreamingListener();
        }
    }

    setupStreamingListener() {
        // Remover listener previo si existe
        if (this.streamingListener) {
            document.removeEventListener('streamingProgress', this.streamingListener);
        }
        
        this.streamingListener = (event) => {
            const { data, complete, timestamp } = event.detail;
            console.log('Popup - Progreso streaming:', data?.length || 0, 'Complete:', complete);
            
            // Actualizar progreso visual
            this.updateStreamingProgress(complete);
            
            // Si está completo, procesar los datos
            if (complete && data) {
                this.handleStreamingComplete(data);
            }
        };
        
        document.addEventListener('streamingProgress', this.streamingListener);
    }
    
    updateStreamingProgress(complete) {
        const loadingProgress = document.getElementById('loadingProgress');
        const loadingText = document.querySelector('.loading-text');
        
        if (loadingProgress) {
            if (complete) {
                loadingProgress.textContent = '100%';
                if (loadingText) {
                    loadingText.textContent = 'Finalizando análisis...';
                }
            } else {
                // Incrementar progreso gradualmente durante streaming
                this.currentProgress = Math.min(this.currentProgress + 5, 85);
                loadingProgress.textContent = `${this.currentProgress}%`;
                
                if (loadingText) {
                    const texts = [
                        'Procesando información...',
                        'Analizando contexto...',
                        'Generando insights...',
                        'Preparando reporte...'
                    ];
                    const randomText = texts[Math.floor(Math.random() * texts.length)];
                    loadingText.textContent = randomText;
                }
            }
        }
    }
    
    handleStreamingComplete(data) {
        console.log('Popup - Streaming completado, procesando datos finales');
        // Simular respuesta completa para el manejo existente
        const response = {
            success: true,
            data: data,
            streaming: true
        };
        setTimeout(() => this.handleWebhookResponse(response), 500);
    }

    hideLoading() {
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.setAttribute('aria-hidden', 'true');
            loadingOverlay.style.display = 'none';
        }
        this.setProcessingState(false);
    }

    showModal() {
        const modal = document.getElementById('modalOverlay');
        const content = document.getElementById('summaryContent');
        
        if (modal) {
            modal.setAttribute('aria-hidden', 'false');
            modal.style.display = 'flex';
            modal.classList.add('modal-opening');
            
            // Focus management
            setTimeout(() => {
                const closeBtn = document.getElementById('closeBtn');
                if (closeBtn) closeBtn.focus();
            }, 100);
        }
    }

    closeModal() {
        const modal = document.getElementById('modalOverlay');
        if (modal) {
            modal.setAttribute('aria-hidden', 'true');
            modal.style.display = 'none';
            modal.classList.remove('modal-opening');
            
            // Return focus to trigger button
            const resumirBtn = document.getElementById('resumirChatBtn');
            if (resumirBtn) resumirBtn.focus();
        }
    }

    isModalOpen() {
        const modal = document.getElementById('modalOverlay');
        return modal && modal.style.display !== 'none' && modal.getAttribute('aria-hidden') !== 'true';
    }

    showNotification(message, type = 'info') {
        // Remove existing notification
        const existingNotif = document.querySelector('.notification');
        if (existingNotif) {
            existingNotif.remove();
        }

        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.setAttribute('role', 'alert');
        notification.setAttribute('aria-live', 'assertive');
        
        document.body.appendChild(notification);
        
        // Show with animation
        setTimeout(() => notification.classList.add('show'), 10);
        
        // Auto hide
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    async enviarAccion(accion) {
        // Obtener info de la página activa
        chrome.tabs.query({active: true, currentWindow: true}, async (tabs) => {
            if (chrome.runtime.lastError) {
                console.error('Error obteniendo tabs:', chrome.runtime.lastError);
                this.handleWebhookError('Error accediendo a la página activa');
                return;
            }
            
            const tab = tabs[0];
            if (!tab) {
                console.error('No se encontró tab activo');
                this.handleWebhookError('No se puede acceder a la página activa');
                return;
            }

            console.log('Tab detectado:', tab.url, tab.title);
            
            // Buscar en cache antes de hacer la request
            if (this.cacheManager) {
                const cachedResult = await this.cacheManager.findSimilarCache(
                    tab.url, 
                    tab.title, 
                    accion
                );
                
                if (cachedResult && cachedResult.similarity > 0.85) {
                    console.log('Usando respuesta desde cache:', cachedResult.similarity);
                    this.hideLoading();
                    
                    // Mostrar indicador de cache
                    this.showNotification(`Análisis desde cache (${Math.round(cachedResult.similarity * 100)}% similar)`, 'info');
                    
                    // Simular respuesta
                    setTimeout(() => {
                        this.handleWebhookResponse({
                            success: true,
                            data: cachedResult.data,
                            fromCache: true
                        });
                    }, 300);
                    return;
                }
            }
            
            // Enviar mensaje al background con datos completos
            chrome.runtime.sendMessage({
                tipo: 'webhook',
                url: 'https://ray.cloude.es/webhook/resumenai',
                datos: {
                    accion: accion,
                    url_completa: tab.url,
                    titulo_pagina: tab.title,
                    timestamp: new Date().toISOString(),
                    user_agent: navigator.userAgent,
                    enableStreaming: true // Habilitar streaming por defecto
                }
            }, async (response) => {
                this.hideLoading();
                
                if (chrome.runtime.lastError) {
                    console.error('Error en comunicación:', chrome.runtime.lastError);
                    this.handleWebhookError('Error de comunicación con el servidor');
                    return;
                }
                
                console.log('Respuesta del webhook:', response);
                
                // Guardar en cache si fue exitoso y no vino del cache
                if (response?.success && response.data && this.cacheManager && !response.fromCache) {
                    await this.cacheManager.saveToCache(
                        tab.url,
                        tab.title,
                        accion,
                        response.data
                    );
                }
                
                this.handleWebhookResponse(response);
            });
        });
    }

    handleWebhookResponse(response) {
        if (response && response.success && response.data) {
            try {
                // Intentar parsear como JSON para el nuevo formato
                let parsedData;
                try {
                    parsedData = JSON.parse(response.data);
                } catch (e) {
                    // Si no es JSON, usar el dato como HTML directo
                    parsedData = response.data;
                }

                // Guardar datos para result window
                chrome.storage.local.set({
                    modalContent: response.data,
                    parsedData: parsedData,
                    contextData: {
                        timestamp: new Date().toISOString(),
                        action: 'webhook_response',
                        dataType: Array.isArray(parsedData) ? 'json_array' : typeof parsedData
                    }
                });

                // Abrir result window optimizada de 800x600
                this.openResultWindow();
                this.showNotification('Análisis completado - Abriendo ventana de resultados', 'success');

            } catch (error) {
                console.error('Error procesando respuesta:', error);
                this.handleWebhookError('Error procesando los datos recibidos');
            }
        } else {
            this.handleWebhookError(response?.error || 'Error al procesar la solicitud');
        }
    }

    openResultWindow() {
        // Calcular posición centrada
        const screenWidth = screen.width;
        const screenHeight = screen.height;
        const windowWidth = 800;
        const windowHeight = 600;
        const left = Math.round((screenWidth - windowWidth) / 2);
        const top = Math.round((screenHeight - windowHeight) / 2);

        // Abrir ventana optimizada
        chrome.windows.create({
            url: 'result_window.html',
            type: 'popup',
            width: windowWidth,
            height: windowHeight,
            left: left,
            top: top,
            focused: true
        }, (window) => {
            console.log('Result window creada:', window.id);
        });
    }

    handleWebhookError(errorMsg) {
        this.hideLoading();
        console.error('Error webhook:', errorMsg);
        
        const content = document.getElementById('summaryContent');
        if (content) {
            content.innerHTML = `
                <div class="error-message">
                    <h3>⚠️ Error</h3>
                    <p>${errorMsg}</p>
                    <p><small>Verifica tu conexión a internet y vuelve a intentar.</small></p>
                </div>`;
            this.showModal();
        }
        this.showNotification('Error: ' + errorMsg, 'error');
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM cargado - APP CLOUDE CRM');
    new PopupController();
});