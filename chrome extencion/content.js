/**
 * Content script para la extensión Agente IA CRM Assistant
 * Se ejecuta en el contexto de las páginas web para interactuar con el DOM
 * @version 1.1.0
 * @description Script mejorado con optimizaciones de rendimiento y manejo de errores
 */

// Configuración de logging para facilitar depuración y control
const DEBUG_MODE = false;
const logger = {
    log: (message, ...args) => DEBUG_MODE && console.log(`🌐 [CRM Assistant] ${message}`, ...args),
    warn: (message, ...args) => console.warn(`⚠️ [CRM Assistant] ${message}`, ...args),
    error: (message, ...args) => console.error(`❌ [CRM Assistant] ${message}`, ...args),
    info: (message, ...args) => console.info(`ℹ️ [CRM Assistant] ${message}`, ...args)
};

logger.info("Content script cargado - Agente IA CRM Assistant");

// Variables globales - usando objeto de configuración para mejor organización
const config = {
    MAX_RETRIES: 3,
    DEBOUNCE_DELAY: 150,
    IDLE_TIMEOUT: 2000,
    RETRY_DELAY_BASE: 1000
};

// Estado de la aplicación - centralizado para mejor gestión
const state = {
    currentUrl: window.location.href,
    extractedId: null,
    isInitialized: false,
    retryCount: 0,
    lastProcessedUrl: null
};

/**
 * Inicializa el content script con manejo de errores y reintentos
 * @returns {Promise<boolean>} Promesa que se resuelve con true si la inicialización fue exitosa
 */
async function initContentScript() {
    try {
        // Evitar inicializaciones duplicadas
        if (state.isInitialized) {
            logger.warn("Content script ya inicializado, omitiendo");
            return true;
        }
        
        logger.info("Inicializando content script en:", state.currentUrl);
        
        // Medición de rendimiento
        const startTime = performance.now();
        
        // Enviar la URL actual al background script para que la procese
        await sendUrlUpdateMessage(state.currentUrl, document.title);

        // Configurar observadores para cambios en la página (para SPAs)
        setupSPADetection();
        
        // Crear botón flotante con retraso para mejor rendimiento usando Promise
        await new Promise(resolve => {
            if (window.requestIdleCallback) {
                requestIdleCallback(() => {
                    createFloatingButton();
                    resolve();
                }, { timeout: config.IDLE_TIMEOUT });
            } else {
                setTimeout(() => {
                    createFloatingButton();
                    resolve();
                }, config.IDLE_TIMEOUT / 2);
            }
        });
        
        // Registrar tiempo de inicialización para análisis de rendimiento
        const initTime = performance.now() - startTime;
        logger.info(`Content script inicializado en ${initTime.toFixed(2)}ms`);
        
        state.isInitialized = true;
        state.retryCount = 0;
        return true;
    } catch (error) {
        logger.error("Error inicializando content script:", error);
        
        // Reintentar inicialización si no se ha excedido el máximo de intentos
        if (state.retryCount < config.MAX_RETRIES) {
            state.retryCount++;
            logger.info(`Reintentando inicialización (${state.retryCount}/${config.MAX_RETRIES})...`);
            
            // Usar espera exponencial para mejor estrategia de reintento
            const retryDelay = config.RETRY_DELAY_BASE * Math.pow(1.5, state.retryCount - 1);
            
            return new Promise(resolve => {
                setTimeout(async () => {
                    const result = await initContentScript();
                    resolve(result);
                }, retryDelay);
            });
        }
        return false;
    }
}

/**
 * Envía un mensaje al background script con la URL actualizada
 * @param {string} url - URL actual
 * @param {string} title - Título de la página
 * @returns {Promise<boolean>} Promesa que se resuelve con true si el mensaje se envió correctamente
 */
function sendUrlUpdateMessage(url, title) {
    return new Promise((resolve, reject) => {
        try {
            // Añadir timestamp para análisis de latencia
            const messageData = {
                type: "URL_UPDATED",
                url: url,
                title: title,
                timestamp: Date.now()
            };
            
            chrome.runtime.sendMessage(messageData, response => {
                if (chrome.runtime.lastError) {
                    const error = chrome.runtime.lastError;
                    logger.warn("Error enviando actualización de URL:", error);
                    reject(error);
                    return;
                }
                
                if (response && response.success) {
                    logger.log("URL actualizada correctamente");
                    resolve(true);
                } else {
                    const errorMsg = (response && response.error) || "Respuesta sin éxito";
                    logger.warn("Problema actualizando URL:", errorMsg);
                    resolve(false); // No rechazamos para evitar interrumpir el flujo
                }
            });
        } catch (error) {
            logger.error("Error enviando mensaje de URL actualizada:", error);
            reject(error);
        }
    });
}

/**
 * Configura la detección de cambios en SPAs (Single Page Applications)
 * Intercepta cambios en la historia del navegador y eventos popstate
 * @returns {Object} Objeto con métodos para limpiar los listeners (para pruebas y limpieza)
 */
function setupSPADetection() {
    // Objeto para almacenar referencias a funciones y observadores para limpieza
    const cleanupHandlers = {
        listeners: [],
        observers: [],
        cleanup: function() {
            this.listeners.forEach(l => window.removeEventListener(l.event, l.handler));
            this.observers.forEach(o => o.disconnect());
            // Restaurar métodos originales si es necesario
            if (this.originalPushState) history.pushState = this.originalPushState;
            if (this.originalReplaceState) history.replaceState = this.originalReplaceState;
        }
    };
    
    try {
        // Guardar referencias a los métodos originales
        const originalPushState = history.pushState;
        const originalReplaceState = history.replaceState;
        
        cleanupHandlers.originalPushState = originalPushState;
        cleanupHandlers.originalReplaceState = originalReplaceState;
        
        // Crear función de manejo de URL con debounce incorporado
        const debouncedHandleUrlChange = debounce(handleUrlChange, config.DEBOUNCE_DELAY);
        
        // Interceptar pushState con mejor manejo de errores
        history.pushState = function(...args) {
            try {
                originalPushState.apply(history, args);
                debouncedHandleUrlChange();
            } catch (error) {
                logger.error("Error en pushState original:", error);
                // Intentar ejecutar la función original sin modificaciones
                try {
                    originalPushState.call(history, ...args);
                } catch (fallbackError) {
                    logger.error("Error en fallback de pushState:", fallbackError);
                }
            }
        };
        
        // Interceptar replaceState con mejor manejo de errores
        history.replaceState = function(...args) {
            try {
                originalReplaceState.apply(history, args);
                debouncedHandleUrlChange();
            } catch (error) {
                logger.error("Error en replaceState original:", error);
                // Intentar ejecutar la función original sin modificaciones
                try {
                    originalReplaceState.call(history, ...args);
                } catch (fallbackError) {
                    logger.error("Error en fallback de replaceState:", fallbackError);
                }
            }
        };
        
        // Registrar listeners para limpieza posterior
        const addListener = (event, handler) => {
            window.addEventListener(event, handler);
            cleanupHandlers.listeners.push({ event, handler });
        };
        
        // Listener para eventos popstate
        addListener("popstate", debouncedHandleUrlChange);
        
        // Listener para cambios en el hash de la URL (común en SPAs)
        addListener("hashchange", debouncedHandleUrlChange);
        
        // Listener para cambios en el título usando MutationObserver
        const titleObserver = new MutationObserver(mutations => {
            for (const mutation of mutations) {
                if (document.title !== mutation.oldValue) {
                    debouncedHandleUrlChange();
                    break; // Salir del bucle una vez que encontramos un cambio
                }
            }
        });
        
        // Observar cambios en el título si existe
        const titleElement = document.querySelector('title');
        if (titleElement) {
            titleObserver.observe(titleElement, {
                subtree: true,
                characterData: true,
                childList: true,
                characterDataOldValue: true
            });
            cleanupHandlers.observers.push(titleObserver);
        } else {
            // Si no existe el título, observar cuando se añada al head
            const headObserver = new MutationObserver(mutations => {
                const titleElement = document.querySelector('title');
                if (titleElement) {
                    titleObserver.observe(titleElement, {
                        subtree: true,
                        characterData: true,
                        childList: true,
                        characterDataOldValue: true
                    });
                    cleanupHandlers.observers.push(titleObserver);
                    headObserver.disconnect();
                }
            });
            
            const headElement = document.querySelector('head');
            if (headElement) {
                headObserver.observe(headElement, { childList: true, subtree: true });
                cleanupHandlers.observers.push(headObserver);
            }
        }
        
        logger.info("Detección de SPA configurada correctamente");
        return cleanupHandlers;
    } catch (error) {
        logger.error("Error configurando detección de SPA:", error);
        return cleanupHandlers;
    }
}
    
/**
 * Implementación de función debounce para limitar la frecuencia de ejecución de funciones
 * @param {Function} func - Función a ejecutar con debounce
 * @param {number} wait - Tiempo de espera en ms
 * @param {boolean} [immediate=false] - Si debe ejecutarse inmediatamente
 * @returns {Function} - Función con debounce aplicado
 */
function debounce(func, wait, immediate = false) {
    let timeout;
    return function(...args) {
        const context = this;
        const later = function() {
            timeout = null;
            if (!immediate) func.apply(context, args);
        };
        const callNow = immediate && !timeout;
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
        if (callNow) func.apply(context, args);
    };
}

/**
 * Maneja los cambios de URL en la aplicación
 * @param {Event} [event] - Evento que desencadenó el cambio (opcional)
 */
function handleUrlChange(event) {
    try {
        const newUrl = window.location.href;
        const newTitle = document.title;
        
        // Almacenar la última URL procesada para evitar duplicados
        if (state.lastProcessedUrl === newUrl) {
            logger.log("URL ya procesada, omitiendo");
            return;
        }
        
        // Actualizar la URL procesada en el estado
        state.lastProcessedUrl = newUrl;
        
        // Verificar si realmente cambió la URL o el título
        if (newUrl !== state.currentUrl || (event && event.type === "popstate")) {
            // Registrar cambio para análisis de rendimiento
            const changeData = {
                oldUrl: state.currentUrl,
                newUrl: newUrl,
                title: newTitle,
                timestamp: Date.now()
            };
            
            logger.log("Cambio de URL detectado:", changeData);
            
            // Actualizar el estado con la nueva URL
            state.currentUrl = newUrl;
            
            // Notificar al background script sobre el cambio
            // Usamos Promise para mejor manejo asíncrono
            sendUrlUpdateMessage(state.currentUrl, newTitle)
                .catch(error => {
                    logger.error("Error notificando cambio de URL:", error);
                });
        }
    } catch (error) {
        logger.error("Error manejando cambio de URL:", error);
    }
}
}

/**
 * Listener para mensajes desde el popup o background script
 * Maneja diferentes tipos de mensajes y envía respuestas apropiadas
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    try {
        if (!message || !message.type) {
            console.warn("⚠️ Mensaje recibido sin tipo en content script");
            sendResponse({
                success: false,
                error: "Mensaje sin tipo"
            });
            return true;
        }
        
        console.log("📨 Mensaje recibido en content script:", message.type);
        
        switch (message.type) {
            case "GET_PAGE_INFO":
                handleGetPageInfo(sendResponse);
                break;
                
            case "EXTRACT_CONTENT":
                handleExtractContent(sendResponse);
                break;
                
            case "CHECK_ELEMENT_EXISTS":
                handleCheckElementExists(message.selector, sendResponse);
                break;
                
            default:
                console.warn("⚠️ Tipo de mensaje no reconocido en content script:", message.type);
                sendResponse({
                    success: false,
                    error: "Tipo de mensaje no reconocido"
                });
        }
    } catch (error) {
        console.error("❌ Error procesando mensaje en content script:", error);
        sendResponse({
            success: false,
            error: error.message || "Error desconocido procesando mensaje"
        });
    }
    
    return true; // Mantener el canal abierto para respuestas asíncronas
});

/**
 * Maneja la solicitud de información de la página
 * @param {Function} sendResponse - Función para enviar respuesta
 */
function handleGetPageInfo(sendResponse) {
    try {
        sendResponse({
            success: true,
            data: {
                url: window.location.href,
                title: document.title,
                domain: window.location.hostname,
                path: window.location.pathname,
                timestamp: new Date().toISOString()
            }
        });
    } catch (error) {
        console.error("❌ Error obteniendo información de página:", error);
        sendResponse({
            success: false,
            error: error.message || "Error obteniendo información de página"
        });
    }
}

/**
 * Maneja la solicitud de extracción de contenido
 * @param {Function} sendResponse - Función para enviar respuesta
 */
function handleExtractContent(sendResponse) {
    try {
        const content = extractPageContent();
        sendResponse({
            success: true,
            content: content,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error("❌ Error extrayendo contenido:", error);
        sendResponse({
            success: false,
            error: error.message || "Error extrayendo contenido"
        });
    }
}

/**
 * Verifica si un elemento existe en la página
 * @param {string} selector - Selector CSS del elemento a verificar
 * @param {Function} sendResponse - Función para enviar respuesta
 */
function handleCheckElementExists(selector, sendResponse) {
    try {
        if (!selector) {
            sendResponse({
                success: false,
                error: "Selector no proporcionado"
            });
            return;
        }
        
        const element = document.querySelector(selector);
        sendResponse({
            success: true,
            exists: !!element,
            visible: element ? isElementVisible(element) : false
        });
    } catch (error) {
        console.error(`❌ Error verificando elemento ${selector}:`, error);
        sendResponse({
            success: false,
            error: error.message || "Error verificando elemento"
        });
    }
}

/**
 * Verifica si un elemento es visible en la página
 * @param {Element} element - Elemento DOM a verificar
 * @returns {boolean} - true si el elemento es visible
 */
function isElementVisible(element) {
    if (!element) return false;
    
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           style.opacity !== '0' &&
           element.offsetWidth > 0 &&
           element.offsetHeight > 0;
}

/**
 * Crea un botón flotante en la página para acceso rápido a funcionalidades
 * @returns {Promise<HTMLElement|null>} Promesa que se resuelve con el elemento del botón creado o null si hay error
 */
function createFloatingButton() {
    return new Promise((resolve) => {
        // Medición de rendimiento
        const startTime = performance.now();
        
        // Verificar si ya existe y eliminarlo si existe
        const existing = document.getElementById('crm-ai-floating-btn');
        if (existing) {
            existing.remove();
            logger.log("Botón flotante existente eliminado");
        }
        
        // Agregar estilos primero para evitar FOUC (Flash of Unstyled Content)
        addFloatingButtonStyles();
        
        // Usar requestAnimationFrame para sincronizar con el ciclo de renderizado
        requestAnimationFrame(() => {
            try {
                // Usar DocumentFragment para mejor rendimiento
                const fragment = document.createDocumentFragment();
                
                // Crear contenedor del botón con estilos más agresivos
                const floatingContainer = document.createElement('div');
                floatingContainer.id = 'crm-ai-floating-btn';
                floatingContainer.className = 'crm-floating-container';
                
                // Estilos inline muy específicos para asegurar visibilidad
                // Usando Object.assign para mejor rendimiento que template strings
                const containerStyles = {
                    position: 'fixed',
                    bottom: '20%',
                    right: '20px',
                    zIndex: '2147483647',
                    display: 'block',
                    visibility: 'visible',
                    opacity: '1',
                    pointerEvents: 'auto',
                    width: '80px',
                    height: '80px',
                    margin: '0',
                    padding: '0',
                    border: 'none',
                    background: 'transparent',
                    transform: 'none',
                    clip: 'auto',
                    overflow: 'visible',
                    contain: 'layout style' // Optimización de rendimiento
                };
                
                // Aplicar estilos con !important
                Object.entries(containerStyles).forEach(([prop, value]) => {
                    floatingContainer.style.setProperty(prop, value, 'important');
                });
            
                // Crear elementos del botón de forma programática para mejor rendimiento
                const mainBtn = document.createElement('div');
                mainBtn.id = 'main-floating-btn';
                mainBtn.className = 'floating-btn-main';
                
                // Aplicar estilos usando setProperty para mejor rendimiento
                const mainBtnStyles = {
                    width: '70px',
                    height: '70px',
                    background: 'linear-gradient(135deg, #007AFF 0%, #5AC8FA 100%)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 12px 40px rgba(0, 122, 255, 0.4)',
                    border: '3px solid rgba(255, 255, 255, 0.3)',
                    position: 'relative',
                    zIndex: '2147483647',
                    transition: 'transform 0.3s ease, box-shadow 0.3s ease',
                    willChange: 'transform, box-shadow',
                    touchAction: 'manipulation'
                };
                
                Object.entries(mainBtnStyles).forEach(([prop, value]) => {
                    mainBtn.style.setProperty(prop, value, 'important');
                });
                
                // Crear icono del botón
                const btnIcon = document.createElement('div');
                btnIcon.className = 'btn-icon';
                btnIcon.style.setProperty('font-size', '28px', 'important');
                btnIcon.style.setProperty('user-select', 'none', 'important');
                btnIcon.style.setProperty('color', 'white', 'important');
                btnIcon.textContent = '🤖';
                mainBtn.appendChild(btnIcon);
                
                // Crear menú flotante
                const floatingMenu = document.createElement('div');
                floatingMenu.id = 'floating-menu';
                floatingMenu.className = 'floating-menu';
                
                // Aplicar estilos al menú flotante
                const menuStyles = {
                    position: 'absolute',
                    bottom: '80px',
                    right: '0',
                    background: 'rgba(255, 255, 255, 0.95)',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)', // Soporte para Safari
                    borderRadius: '16px',
                    padding: '8px',
                    boxShadow: '0 16px 40px rgba(0, 0, 0, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.3)',
                    opacity: '0',
                    visibility: 'hidden',
                    transform: 'translateY(10px) scale(0.9)',
                    transition: 'opacity 0.3s ease, transform 0.3s ease, visibility 0.3s ease',
                    minWidth: '200px',
                    zIndex: '2147483647',
                    willChange: 'transform, opacity',
                    contain: 'content'
                };
                
                Object.entries(menuStyles).forEach(([prop, value]) => {
                    floatingMenu.style.setProperty(prop, value, 'important');
                });
            
                // Crear elementos de menú
                const menuItems = [
                    { action: 'summarize', icon: '📝', text: 'Resumir Chat' },
                    { action: 'speech', icon: '🎯', text: 'Crear Speech' }
                ];
                
                // Crear elementos de menú con estilos optimizados
                menuItems.forEach(item => {
                    const menuItem = document.createElement('div');
                    menuItem.className = 'menu-item';
                    menuItem.setAttribute('data-action', item.action);
                    
                    // Aplicar estilos usando setProperty para mejor rendimiento
                    const menuItemStyles = {
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 16px',
                        borderRadius: '12px',
                        cursor: 'pointer',
                        transition: 'background-color 0.2s ease, color 0.2s ease',
                        margin: '2px 0',
                        userSelect: 'none',
                        WebkitTapHighlightColor: 'transparent'
                    };
                    
                    Object.entries(menuItemStyles).forEach(([prop, value]) => {
                        menuItem.style.setProperty(prop, value, 'important');
                    });
                
                const menuIcon = document.createElement('div');
                menuIcon.className = 'menu-icon';
                menuIcon.setAttribute('style', 'font-size: 20px; width: 24px; text-align: center;');
                menuIcon.textContent = item.icon;
                
                const menuText = document.createElement('div');
                menuText.className = 'menu-text';
                menuText.setAttribute('style', 'font-size: 14px; font-weight: 600; color: #374151;');
                menuText.textContent = item.text;
                
                menuItem.appendChild(menuIcon);
                menuItem.appendChild(menuText);
                floatingMenu.appendChild(menuItem);
            });
            
            // Ensamblar el botón
            floatingContainer.appendChild(mainBtn);
            floatingContainer.appendChild(floatingMenu);
            fragment.appendChild(floatingContainer);
            
            // Agregar al DOM de forma eficiente
            if (document.body) {
                document.body.appendChild(fragment);
            } else if (document.documentElement) {
                document.documentElement.appendChild(fragment);
            }
            
            // Configurar funcionalidad
            setupFloatingButtonEvents();
            
            console.log("🔘 Botón flotante creado y añadido al DOM");
            
            // Usar MutationObserver para detectar si el botón es eliminado
            const observer = new MutationObserver((mutations) => {
                if (!document.getElementById('crm-ai-floating-btn')) {
                    console.log("⚠️ Botón flotante eliminado, recreándolo...");
                    observer.disconnect();
                    createFloatingButton();
                }
            });
            
            // Observar cambios en el body
            if (document.body) {
                observer.observe(document.body, { childList: true, subtree: true });
            }
            
            // Verificación visual inmediata con animación suave
            const verifyButton = () => {
                const btn = document.getElementById('main-floating-btn');
                if (btn) {
                    btn.style.animation = 'pulse 2s ease-in-out infinite';
                    return true;
                }
                return false;
            };
            
            // Verificar inmediatamente
            setTimeout(verifyButton, 100);
            
        } catch (error) {
            console.error("❌ Error creando botón flotante:", error);
            
            // Reintento con método más simple
            setTimeout(() => {
                createSimpleFloatingButton();
            }, 1000);
        }
    }, 200);
}

// Método de respaldo más simple para crear el botón flotante
function createSimpleFloatingButton() {
    const simpleBtn = document.createElement('div');
    simpleBtn.id = 'crm-ai-floating-btn-simple';
    simpleBtn.innerHTML = '🤖';
    simpleBtn.style.cssText = `
        position: fixed !important;
        bottom: 20px !important;
        right: 20px !important;
        width: 60px !important;
        height: 60px !important;
        background: #007AFF !important;
        border-radius: 50% !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        font-size: 24px !important;
        color: white !important;
        cursor: pointer !important;
        z-index: 2147483647 !important;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3) !important;
    `;
    
    simpleBtn.addEventListener('click', () => {
        executeFloatingAction('summarize');
    });
    
    document.body.appendChild(simpleBtn);
    console.log("🔘 Botón flotante simple creado como respaldo");
}

// Agregar estilos CSS para el botón flotante
function addFloatingButtonStyles() {
    if (document.getElementById('crm-ai-floating-styles')) return;
    
    const styles = document.createElement('style');
    styles.id = 'crm-ai-floating-styles';
    styles.innerHTML = `
        #crm-ai-floating-btn {
            position: fixed !important;
            bottom: 50% !important;
            right: 30px !important;
            z-index: 999999 !important;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif !important;
            pointer-events: auto !important;
            display: block !important;
        }
        
        .floating-btn-main {
            width: 70px !important;
            height: 70px !important;
            background: linear-gradient(135deg, #007AFF 0%, #5AC8FA 100%) !important;
            border-radius: 50% !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            cursor: move !important;
            box-shadow: 0 12px 40px rgba(0, 122, 255, 0.4) !important;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
            backdrop-filter: blur(10px) !important;
            border: 3px solid rgba(255, 255, 255, 0.3) !important;
            position: relative !important;
        }
        
        .floating-btn-main:hover {
            transform: scale(1.1);
            box-shadow: 0 12px 40px rgba(102, 126, 234, 0.4);
        }
        
        .btn-icon {
            font-size: 24px;
            user-select: none;
        }
        
        .floating-menu {
            position: absolute;
            bottom: 80px;
            right: 0;
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(20px);
            border-radius: 16px;
            padding: 8px;
            box-shadow: 0 16px 40px rgba(0, 0, 0, 0.1);
            border: 1px solid rgba(255, 255, 255, 0.3);
            opacity: 0;
            visibility: hidden;
            transform: translateY(10px) scale(0.9);
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            min-width: 200px;
        }
        
        .floating-menu.active {
            opacity: 1;
            visibility: visible;
            transform: translateY(0) scale(1);
        }
        
        .menu-item {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px 16px;
            border-radius: 12px;
            cursor: pointer;
            transition: all 0.2s ease;
            margin: 2px 0;
        }
        
        .menu-item:hover {
            background: rgba(102, 126, 234, 0.1);
            transform: translateX(-2px);
        }
        
        .menu-icon {
            font-size: 20px;
            width: 24px;
            text-align: center;
        }
        
        .menu-text {
            font-size: 14px;
            font-weight: 600;
            color: #374151;
        }
        
        /* Animación de dragging */
        .floating-btn-main.dragging {
            transform: scale(1.2);
            box-shadow: 0 16px 48px rgba(102, 126, 234, 0.5);
            transition: none;
        }
        
        /* Animación de pulso */
        @keyframes pulse {
            0% {
                transform: scale(1);
                box-shadow: 0 12px 40px rgba(0, 122, 255, 0.4);
            }
            50% {
                transform: scale(1.05);
                box-shadow: 0 16px 48px rgba(0, 122, 255, 0.6);
            }
            100% {
                transform: scale(1);
                box-shadow: 0 12px 40px rgba(0, 122, 255, 0.4);
            }
        }
    `;
    
    document.head.appendChild(styles);
}

// Configurar eventos del botón flotante con mejor rendimiento y usabilidad
function setupFloatingButtonEvents() {
    const mainBtn = document.getElementById('main-floating-btn');
    const menu = document.getElementById('floating-menu');
    const container = document.getElementById('crm-ai-floating-btn');
    
    let isDragging = false;
    let dragOffset = { x: 0, y: 0 };
    let lastClickTime = 0; // Para detectar doble clic
    const dragThreshold = 5; // Umbral para considerar un movimiento como arrastre
    
    // Función optimizada para mostrar/ocultar el menú
    const toggleMenu = (show) => {
        if (show === undefined) {
            show = !menu.classList.contains('active');
        }
        
        // Usar requestAnimationFrame para cambios visuales
        requestAnimationFrame(() => {
            menu.classList.toggle('active', show);
        });
    };
    
    // Toggle del menú con detección de doble clic
    mainBtn.addEventListener('click', (e) => {
        if (isDragging) return;
        
        // Detectar doble clic para resetear posición
        const now = Date.now();
        if (now - lastClickTime < 300) { // 300ms para doble clic
            // Resetear posición a la esquina inferior derecha
            container.style.right = '20px';
            container.style.bottom = '20%';
            container.style.left = 'auto';
            container.style.top = 'auto';
            return;
        }
        lastClickTime = now;
        
        toggleMenu();
    });
    
    // Cerrar menú al hacer clic fuera con mejor rendimiento
    document.addEventListener('click', (e) => {
        if (menu.classList.contains('active') && !container.contains(e.target)) {
            toggleMenu(false);
        }
    });
    
    // Funcionalidad de arrastrar mejorada
    mainBtn.addEventListener('mousedown', (e) => {
        isDragging = false;
        const rect = container.getBoundingClientRect();
        dragOffset.x = e.clientX - rect.left;
        dragOffset.y = e.clientY - rect.top;
        
        mainBtn.classList.add('dragging');
        
        const handleMouseMove = (e) => {
            const deltaX = e.clientX - (rect.left + dragOffset.x);
            const deltaY = e.clientY - (rect.top + dragOffset.y);
            
            // Si el movimiento es significativo, considerar como arrastre
            if (!isDragging && (Math.abs(deltaX) > dragThreshold || Math.abs(deltaY) > dragThreshold)) {
                isDragging = true;
                // Ocultar menú durante el arrastre
                if (menu.classList.contains('active')) {
                    toggleMenu(false);
                }
            }
            
            if (isDragging) {
                // Usar requestAnimationFrame para mejor rendimiento
                requestAnimationFrame(() => {
                    const x = e.clientX - dragOffset.x;
                    const y = e.clientY - dragOffset.y;
                    
                    // Mantener dentro de los límites de la ventana con margen de seguridad
                    const margin = 10;
                    const maxX = window.innerWidth - container.offsetWidth - margin;
                    const maxY = window.innerHeight - container.offsetHeight - margin;
                    
                    container.style.left = Math.max(margin, Math.min(x, maxX)) + 'px';
                    container.style.top = Math.max(margin, Math.min(y, maxY)) + 'px';
                    container.style.right = 'auto';
                    container.style.bottom = 'auto';
                });
            }
        };
        
        const handleMouseUp = () => {
            mainBtn.classList.remove('dragging');
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            
            // Pequeño delay para distinguir click de drag
            setTimeout(() => {
                isDragging = false;
            }, 50); // Reducido para mejor respuesta
        };
        
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    });
    
    // Soporte para dispositivos táctiles
    mainBtn.addEventListener('touchstart', (e) => {
        isDragging = false;
        const touch = e.touches[0];
        const rect = container.getBoundingClientRect();
        dragOffset.x = touch.clientX - rect.left;
        dragOffset.y = touch.clientY - rect.top;
        
        mainBtn.classList.add('dragging');
        e.preventDefault(); // Prevenir scroll en móviles
    }, { passive: false });
    
    mainBtn.addEventListener('touchmove', (e) => {
        const touch = e.touches[0];
        const rect = container.getBoundingClientRect();
        const deltaX = touch.clientX - (rect.left + dragOffset.x);
        const deltaY = touch.clientY - (rect.top + dragOffset.y);
        
        if (!isDragging && (Math.abs(deltaX) > dragThreshold || Math.abs(deltaY) > dragThreshold)) {
            isDragging = true;
            if (menu.classList.contains('active')) {
                toggleMenu(false);
            }
        }
        
        if (isDragging) {
            requestAnimationFrame(() => {
                const x = touch.clientX - dragOffset.x;
                const y = touch.clientY - dragOffset.y;
                
                const margin = 10;
                const maxX = window.innerWidth - container.offsetWidth - margin;
                const maxY = window.innerHeight - container.offsetHeight - margin;
                
                container.style.left = Math.max(margin, Math.min(x, maxX)) + 'px';
                container.style.top = Math.max(margin, Math.min(y, maxY)) + 'px';
                container.style.right = 'auto';
                container.style.bottom = 'auto';
            });
            
            e.preventDefault(); // Prevenir scroll solo si estamos arrastrando
        }
    }, { passive: false });
    
    mainBtn.addEventListener('touchend', () => {
        mainBtn.classList.remove('dragging');
        
        // Si no hubo arrastre significativo, considerar como tap (clic)
        if (!isDragging) {
            toggleMenu();
        }
        
        setTimeout(() => {
            isDragging = false;
        }, 50);
    });
    
    // Eventos de los items del menú con delegación para mejor rendimiento
    menu.addEventListener('click', (e) => {
        const item = e.target.closest('.menu-item');
        if (item) {
            e.stopPropagation();
            const action = item.getAttribute('data-action');
            executeFloatingAction(action);
            toggleMenu(false);
        }
    });
}

// Ejecutar acción desde el botón flotante con mejor rendimiento
function executeFloatingAction(action) {
    console.log(`🎯 Ejecutando acción flotante: ${action}`);
    
    // Mostrar feedback visual inmediato
    showFloatingFeedback(action);
    
    // Extraer contenido mínimo necesario para la acción
    const pageInfo = {
        url: window.location.href,
        title: document.title,
        timestamp: Date.now()
    };
    
    // Usar setTimeout para no bloquear la UI
    setTimeout(() => {
        try {
            // Enviar mensaje al popup para ejecutar la acción con manejo de errores
            chrome.runtime.sendMessage({
                type: "FLOATING_ACTION",
                action: action,
                ...pageInfo
            }, response => {
                const error = chrome.runtime.lastError;
                if (error) {
                    console.error('Error al enviar mensaje:', error);
                    showFloatingFeedback('error');
                    return;
                }
                
                // Mostrar feedback de éxito si hay respuesta
                if (response && response.success) {
                    showFloatingFeedback('success');
                }
            });
        } catch (error) {
            console.error('Error al ejecutar acción flotante:', error);
            showFloatingFeedback('error');
        }
    }, 0);
    
    // Devolver true para indicar que la acción se inició correctamente
    return true;
}

// Mostrar feedback visual con animaciones mejoradas
function showFloatingFeedback(action) {
    const mainBtn = document.getElementById('main-floating-btn');
    if (!mainBtn) return false;
    
    // Guardar el contenido original
    const originalContent = mainBtn.innerHTML;
    const originalBackground = mainBtn.style.background;
    
    // Mapeo de acciones a íconos y colores
    const feedbackConfig = {
        summarize: { icon: '📝', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' },
        speech: { icon: '🎯', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' },
        success: { icon: '✅', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' },
        error: { icon: '❌', background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' },
        loading: { icon: '⏳', background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }
    };
    
    // Obtener configuración para la acción o usar valores por defecto
    const config = feedbackConfig[action] || { icon: '⚡', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' };
    
    // Aplicar cambios con animación suave
    mainBtn.style.transition = 'background 0.3s ease';
    mainBtn.innerHTML = `<div class="btn-icon" style="animation: pulse 1s infinite;">${config.icon}</div>`;
    mainBtn.style.background = config.background;
    
    // Añadir clase de animación si no existe ya
    if (!document.querySelector('#floating-btn-animations')) {
        const style = document.createElement('style');
        style.id = 'floating-btn-animations';
        style.textContent = `
            @keyframes pulse {
                0% { transform: scale(1); }
                50% { transform: scale(1.1); }
                100% { transform: scale(1); }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Restaurar después de un tiempo con transición suave
    setTimeout(() => {
        mainBtn.style.transition = 'background 0.5s ease';
        mainBtn.innerHTML = originalContent;
        mainBtn.style.background = originalBackground;
        
        // Restaurar transición original después
        setTimeout(() => {
            mainBtn.style.transition = '';
        }, 500);
    }, action === 'error' ? 2000 : 1500);
    
    return true;
}

/**
 * Extrae y procesa el contenido relevante de la página actual con rendimiento optimizado
 * @returns {Promise<string>} Promesa con el contenido extraído y formateado
 */
function extractPageContent() {
    try {
        logger.info("🔍 Iniciando extracción de contenido...");
        const startTime = performance.now();
        
        // Usar un objeto para almacenar el contenido, más eficiente que un array para concatenar
        const content = {};
        
        // Extraer metadatos básicos - Ejecutar en paralelo con otras extracciones
        const metadataPromise = new Promise(resolve => {
            // Usar requestIdleCallback para mejor rendimiento
            (window.requestIdleCallback || window.setTimeout)(() => {
                try {
                    const metadata = extractMetadata();
                    resolve(metadata);
                } catch (e) {
                    logger.warn("⚠️ Error extrayendo metadatos:", e);
                    resolve("");
                }
            }, { timeout: 1000 });
        });
        
        // Usar un worker para procesar el DOM en segundo plano si está disponible
        const processDOM = () => {
            // Crear un clon ligero del DOM usando solo los elementos necesarios
            const tempDiv = document.createElement('div');
            // Usar innerHTML con un selector específico para reducir la carga
            const mainContent = document.querySelector('main, article, #content, .content, [role="main"]');
            tempDiv.innerHTML = mainContent ? mainContent.innerHTML : document.body.innerHTML;
            
            // Remover elementos no deseados - Optimizado con selector combinado y agrupado por tipo
            const unwantedSelectors = {
                // Elementos de script y estilo
                scriptStyle: 'script, style, noscript, link, meta, template',
                // Elementos SVG y gráficos
                graphics: 'svg, path, canvas',
                // Elementos de navegación y estructura
                navigation: 'nav, header, footer, aside, menu, [role="banner"], [role="navigation"], [role="complementary"]',
                // Elementos publicitarios y popups
                ads: '.advertisement, .ads, .banner, .popup, .modal, .overlay, .notification, .cookie',
                // Elementos ocultos
                hidden: '[aria-hidden="true"], [data-nosnippet], .hidden, .invisible, [style*="display: none"], [style*="visibility: hidden"], [style*="opacity: 0"]',
                // Iframes y elementos embebidos
                embedded: 'iframe'
            };
            
            // Contador para estadísticas
            let removedElements = 0;
            
            // Función optimizada para remover elementos usando un solo recorrido del DOM
            const removeElements = (selector, container) => {
                try {
                    // Usar un solo querySelectorAll para mejor rendimiento
                    const elements = container.querySelectorAll(selector);
                    // Convertir a array y procesar en lotes para mejor rendimiento
                    const elementsArray = Array.from(elements);
                    
                    // Procesar en lotes de 50 elementos
                    const batchSize = 50;
                    for (let i = 0; i < elementsArray.length; i += batchSize) {
                        const batch = elementsArray.slice(i, i + batchSize);
                        batch.forEach(el => {
                            if (el && el.parentNode) {
                                el.parentNode.removeChild(el);
                                removedElements++;
                            }
                        });
                    }
                    return true;
                } catch (e) {
                    logger.warn(`⚠️ Error removiendo selector ${selector}:`, e);
                    return false;
                }
            };
            
            // Remover elementos por grupos para mejor rendimiento
            Object.values(unwantedSelectors).forEach(selector => {
                removeElements(selector, tempDiv);
            });
            
            return { tempDiv, removedElements };
        };
        
        // Procesar DOM en segundo plano
        const { tempDiv, removedElements } = processDOM();
        logger.debug(`🧹 Elementos removidos: ${removedElements}`);
        
        // Extraer texto visible principal en paralelo usando requestIdleCallback
        const mainContentPromise = new Promise(resolve => {
            (window.requestIdleCallback || window.setTimeout)(() => {
                try {
                    const mainContent = extractMainContent(tempDiv);
                    resolve(mainContent);
                } catch (e) {
                    logger.warn("⚠️ Error extrayendo contenido principal:", e);
                    resolve("");
                }
            }, { timeout: 1000 });
        });
        
        // Extraer contenido de conversación/chat en paralelo
        const conversationContentPromise = new Promise(resolve => {
            (window.requestIdleCallback || window.setTimeout)(() => {
                try {
                    const conversationContent = extractConversationContent();
                    resolve(conversationContent);
                } catch (e) {
                    logger.warn("⚠️ Error extrayendo contenido de conversación:", e);
                    resolve("");
                }
            }, { timeout: 1000 });
        });
        
        // Extraer información adicional específica de CRM en paralelo
        const crmInfoPromise = new Promise(resolve => {
            (window.requestIdleCallback || window.setTimeout)(() => {
                try {
                    const crmInfo = extractCRMInfo();
                    resolve(crmInfo);
                } catch (e) {
                    logger.warn("⚠️ Error extrayendo información CRM:", e);
                    resolve("");
                }
            }, { timeout: 1000 });
        });
        
        // Esperar a que todas las extracciones terminen con un timeout para evitar bloqueos
        const timeoutPromise = new Promise(resolve => {
            setTimeout(() => {
                resolve({
                    metadata: `URL: ${window.location.href}\nTítulo: ${document.title}`,
                    mainContent: "[Tiempo de extracción excedido]",
                    conversationContent: "",
                    crmInfo: ""
                });
            }, 5000); // 5 segundos máximo para extracción
        });
        
        // Usar Promise.race para garantizar que siempre tendremos una respuesta
        return Promise.race([
            // Promesa principal con todas las extracciones
            Promise.all([
                metadataPromise,
                mainContentPromise,
                conversationContentPromise,
                crmInfoPromise
            ]).then(results => {
                // Asignar resultados a las propiedades del objeto content
                content.metadata = results[0];
                content.mainContent = results[1];
                content.conversationContent = results[2];
                content.crmInfo = results[3];
                content.url = `URL: ${window.location.href}`;
                return content;
            }),
            // Promesa de timeout como fallback
            timeoutPromise
        ]).then(content => {
            // Unir todo el contenido de forma eficiente
            const result = Object.values(content)
                .filter(Boolean)
                .join('\n\n');
                
            // Limitar el tamaño total para mejor rendimiento de la API
            const maxLength = 15000; // Reducido para mejor rendimiento
            const finalResult = result.length > maxLength ? 
                result.substring(0, maxLength) + '\n\n[Contenido truncado debido a longitud excesiva]' : 
                result;
            
            const endTime = performance.now();
            logger.info(`📄 Extracción completada en ${Math.round(endTime - startTime)}ms. Longitud: ${finalResult.length} caracteres`);
            
            return finalResult;
        });
    } catch (error) {
        console.error("❌ Error extrayendo contenido:", error);
        return `Error extrayendo contenido: ${error.message}\n\nURL: ${window.location.href}`;
    }
}

/**
 * Extrae metadatos básicos de la página de forma asíncrona con rendimiento optimizado
 * @returns {Promise<string>} Promesa con metadatos formateados
 */
function extractMetadata() {
    return new Promise(resolve => {
        try {
            const startTime = performance.now();
            
            // Usar un Map para almacenar metadatos por categoría (mejor rendimiento que arrays)
            const metadataMap = new Map([
                ['basic', []],
                ['og', []],
                ['schema', []]
            ]);
            
            // Añadir metadatos básicos sin consultas DOM
            metadataMap.get('basic').push(`Título: ${document.title || 'No disponible'}`);
            metadataMap.get('basic').push(`URL: ${window.location.href}`);
            
            // Mapa de selectores prioritarios para metadatos con sus etiquetas
            const priorityMetaSelectors = {
                'description': 'Descripción',
                'author': 'Autor',
                'keywords': 'Palabras clave',
                'og:title': 'Título OG',
                'og:description': 'Descripción OG',
                'og:type': 'Tipo OG',
                'og:url': 'URL OG',
                'og:image': 'Imagen OG'
            };
            
            // Cache para evitar procesamiento duplicado
            const processedContent = new Set();
            
            // Obtener todos los metadatos en una sola consulta DOM y convertir a Array para mejor rendimiento
            const metaTags = Array.from(document.querySelectorAll('meta[name], meta[property], meta[itemprop]'));
            
            // Limitar el número de metadatos procesados para mejor rendimiento
            const maxMetaTags = 50;
            const tagsToProcess = metaTags.slice(0, maxMetaTags);
            
            // Procesar metadatos en lotes para no bloquear el hilo principal
            const batchSize = 10;
            for (let i = 0; i < tagsToProcess.length; i += batchSize) {
                const batch = tagsToProcess.slice(i, i + batchSize);
                
                batch.forEach(tag => {
                    if (!tag || !tag.content) return;
                    
                    const name = tag.getAttribute('name');
                    const property = tag.getAttribute('property');
                    const itemprop = tag.getAttribute('itemprop');
                    const attrName = name || property || itemprop;
                    
                    if (!attrName || !tag.content.trim()) return;
                    
                    // Evitar procesar el mismo contenido dos veces
                    if (processedContent.has(attrName)) return;
                    processedContent.add(attrName);
                    
                    // Obtener etiqueta legible
                    const label = priorityMetaSelectors[attrName] || attrName;
                    const content = tag.content.trim();
                    
                    // Clasificar metadatos por tipo
                    if (property && property.startsWith('og:')) {
                        metadataMap.get('og').push(`${label}: ${content}`);
                    } else if (itemprop) {
                        metadataMap.get('schema').push(`${label}: ${content}`);
                    } else if (priorityMetaSelectors[attrName]) {
                        metadataMap.get('basic').push(`${label}: ${content}`);
                    }
                });
            }
            
            // Construir resultado final de forma eficiente
            const result = [];
            
            // Añadir metadatos básicos
            if (metadataMap.get('basic').length > 0) {
                result.push(metadataMap.get('basic').join('\n'));
            }
            
            // Añadir información de Open Graph si existe
            if (metadataMap.get('og').length > 0) {
                result.push(`Información Open Graph:\n${metadataMap.get('og').join('\n')}`);
            }
            
            // Añadir información de Schema si existe
            if (metadataMap.get('schema').length > 0) {
                result.push(`Información Schema:\n${metadataMap.get('schema').join('\n')}`);
            }
            
            const endTime = performance.now();
            logger.debug(`📋 Metadatos extraídos en ${Math.round(endTime - startTime)}ms`);
            
            resolve(result.join('\n\n'));
        } catch (error) {
            logger.warn("⚠️ Error extrayendo metadatos:", error);
            resolve(`Título: ${document.title || 'No disponible'}\nURL: ${window.location.href}`);
        }
    });
}

/**
 * Extrae el contenido principal del cuerpo de la página con algoritmo mejorado
 * @param {Node} bodyClone - Clon del body para procesar
 * @returns {string|null} Contenido principal formateado o null si no hay contenido relevante
 */
function extractMainContent(bodyClone) {
    const startTime = performance.now();
    
    // Cache para evitar cálculos repetidos
    const contentCache = new Map();
    
    // Intentar encontrar el contenido principal usando selectores comunes (ordenados por prioridad)
    const mainSelectors = [
        // Selectores específicos de artículos y contenido principal
        'article, [role="article"], .article, .post, .entry',
        // Selectores de contenido principal
        'main, [role="main"], #main, .main, .main-content',
        // Selectores de contenido genéricos
        '#content, .content, .page-content, .post-content, .entry-content',
        // Selectores de contenedores
        '.container:not(header):not(footer):not(nav), .wrapper:not(header):not(footer):not(nav)'
    ];
    
    let mainElement = null;
    let maxScore = 0;
    
    // Función para calcular la puntuación de relevancia de un elemento
    const calculateRelevanceScore = (element) => {
        // Si ya tenemos el texto en caché, usarlo
        if (!contentCache.has(element)) {
            const text = element.innerText || element.textContent || '';
            contentCache.set(element, text.trim());
        }
        
        const text = contentCache.get(element);
        if (!text || text.length < 100) return 0;
        
        // Calcular puntuación basada en varios factores
        let score = text.length; // Base: longitud del texto
        
        // Bonificación por párrafos (indica contenido estructurado)
        const paragraphs = element.querySelectorAll('p').length;
        score += paragraphs * 50;
        
        // Bonificación por encabezados (indica contenido estructurado)
        const headings = element.querySelectorAll('h1, h2, h3, h4, h5, h6').length;
        score += headings * 100;
        
        // Penalización por enlaces excesivos (posible menú o barra lateral)
        const links = element.querySelectorAll('a').length;
        const linkDensity = links / (text.length / 100);
        if (linkDensity > 5) score *= 0.7;
        
        // Bonificación por imágenes relevantes (posible artículo con imágenes)
        const images = element.querySelectorAll('img').length;
        if (images > 0 && images < 10) score += 50 * images;
        
        // Penalización por estar muy anidado (posible contenido secundario)
        let depth = 0;
        let parent = element.parentElement;
        while (parent && depth < 10) {
            parent = parent.parentElement;
            depth++;
        }
        if (depth > 5) score *= 0.9;
        
        return score;
    };
    
    // Buscar el mejor elemento para cada grupo de selectores
    for (const selectorGroup of mainSelectors) {
        try {
            const elements = bodyClone.querySelectorAll(selectorGroup);
            if (elements.length === 0) continue;
            
            // Evaluar cada elemento y quedarse con el mejor
            for (const element of elements) {
                const score = calculateRelevanceScore(element);
                if (score > maxScore) {
                    mainElement = element;
                    maxScore = score;
                }
            }
            
            // Si encontramos un buen candidato, no seguir buscando
            if (maxScore > 5000) break;
        } catch (e) {
            logger.warn(`Error al procesar selector ${selectorGroup}:`, e);
        }
    }
    
    // Si no se encontró un elemento principal, usar el body pero intentar limpiar primero
    if (!mainElement || maxScore < 1000) {
        logger.debug("⚠️ No se encontró contenido principal específico, usando body limpio");
        
        // Crear un clon limpio del body sin elementos no deseados
        const cleanBody = bodyClone.cloneNode(true);
        
        // Remover elementos que probablemente no son contenido principal
        const unwantedElements = cleanBody.querySelectorAll(
            'header, footer, nav, aside, [role="banner"], [role="navigation"], ' +
            '[role="complementary"], .sidebar, .menu, .navigation, .ad, .ads, ' +
            '.advertisement, .banner, .header, .footer, .nav, .comments'
        );
        
        unwantedElements.forEach(el => {
            if (el && el.parentNode) el.parentNode.removeChild(el);
        });
        
        mainElement = cleanBody;
    } else {
        logger.debug(`🎯 Contenido principal encontrado con puntuación ${maxScore}`);
    }
    
    // Extraer y limpiar el texto (usar cache si está disponible)
    let textContent = contentCache.has(mainElement) ? 
        contentCache.get(mainElement) : 
        (mainElement.innerText || mainElement.textContent || '');
    
    // Limpiar el texto con expresiones regulares optimizadas
    textContent = textContent
        .replace(/\s{2,}/g, ' ')  // Múltiples espacios → un espacio
        .replace(/\n\s*\n/g, '\n')  // Múltiples saltos → un salto
        .replace(/\t/g, ' ')  // Tabs → espacios
        .trim();
    
    // Verificar si hay suficiente contenido
    if (textContent && textContent.length > 50) {
        // Limitar longitud para evitar contenido excesivo
        const maxLength = 10000;
        if (textContent.length > maxLength) {
            textContent = textContent.substring(0, maxLength) + '\n[Contenido truncado...]';
        }
        
        const endTime = performance.now();
        logger.debug(`📝 Contenido principal extraído en ${Math.round(endTime - startTime)}ms`);
        
        return `Contenido principal:\n${textContent}`;
    }
    
    logger.debug("⚠️ No se encontró contenido relevante");
    return null;
}

/**
 * Extrae contenido específico de conversaciones o chats con algoritmo mejorado
 * @returns {Promise<string|null>} Promesa con el contenido de conversación formateado o null si no se encuentra
 */
function extractConversationContent() {
    return new Promise(resolve => {
        try {
            const startTime = performance.now();
            
            // Selectores específicos para elementos de conversación/chat (agrupados por prioridad)
            const conversationSelectors = [
                // Grupo 1: Selectores de alta prioridad (específicos de CRM)
                '.chat-thread, .chat-messages, .conversation-thread, .message-list, .message-thread, .thread-messages, .messages-list',
                
                // Grupo 2: Selectores específicos de plataformas populares
                '.whatsapp-chat, .messenger-chat, .slack-messages, .teams-messages, .zendesk-chat, .intercom-conversation',
                
                // Grupo 3: Selectores genéricos de conversación
                '[class*="conversation"], [class*="chat"], [class*="message"], [id*="conversation"], [id*="chat"], [id*="message"]',
                
                // Grupo 4: Contenedores de conversación
                '.conversation-content, .chat-content, .messages, [data-conversation], [data-chat], [data-message]',
                
                // Grupo 5: Contenedores de historial
                '.chat-history, .conversation-history, .message-history, .chat-container, .conversation-container, .message-container',
                
                // Grupo 6: Burbujas de chat
                '.chat-bubble, .message-bubble, .chat-item, .message-item, .chat-entry, .message-entry, .chat-row, .message-row'
            ];
            
            // Función para calcular la puntuación de relevancia de un contenedor de conversación
            const calculateConversationScore = (element) => {
                // Obtener texto sin clonar para mejor rendimiento
                const text = element.innerText || element.textContent || '';
                if (!text || text.length < 50) return 0;
                
                let score = 0;
                
                // Puntuación base por longitud de texto
                score += text.length * 0.1;
                
                // Bonificación por número de mensajes potenciales
                const messageElements = element.querySelectorAll(
                    '.message, .chat-message, .msg, li, .bubble, .chat-bubble, .message-bubble, ' +
                    '.chat-item, .message-item, .conversation-item, .message-row, .chat-row'
                );
                score += messageElements.length * 100;
                
                // Bonificación por estructura de conversación (alternancia de mensajes)
                const incomingMessages = element.querySelectorAll(
                    '.incoming, .received, .other, .them, [class*="incoming"], [class*="received"]'
                ).length;
                const outgoingMessages = element.querySelectorAll(
                    '.outgoing, .sent, .self, .me, [class*="outgoing"], [class*="sent"]'
                ).length;
                
                // Si hay mensajes entrantes y salientes, es probablemente una conversación
                if (incomingMessages > 0 && outgoingMessages > 0) {
                    score += 500;
                    // Bonificación adicional por equilibrio entre mensajes entrantes/salientes
                    const ratio = Math.min(incomingMessages, outgoingMessages) / 
                                Math.max(incomingMessages, outgoingMessages);
                    score += ratio * 300; // Mayor puntuación si hay equilibrio
                }
                
                // Bonificación por elementos de tiempo/fecha (común en chats)
                const timeElements = element.querySelectorAll(
                    '[class*="time"], [class*="date"], time, .timestamp, [data-time], [data-timestamp]'
                ).length;
                score += timeElements * 50;
                
                // Bonificación por avatares/imágenes de perfil
                const avatarElements = element.querySelectorAll(
                    '.avatar, .profile-pic, .user-image, [class*="avatar"], [class*="profile-pic"]'
                ).length;
                score += avatarElements * 50;
                
                // Penalización si contiene muchos enlaces (menos probable que sea chat)
                const links = element.querySelectorAll('a').length;
                if (links > 10) {
                    score -= links * 10;
                }
                
                return Math.max(0, score); // No permitir puntuaciones negativas
            };
            
            // Buscar el mejor contenedor de conversación
            let bestConversationContainer = null;
            let bestScore = 0;
            let bestSelector = '';
            
            // Cache para evitar procesar el mismo elemento múltiples veces
            const processedElements = new WeakSet();
            
            // Procesar cada grupo de selectores en orden de prioridad
            for (const selectorGroup of conversationSelectors) {
                try {
                    const elements = document.querySelectorAll(selectorGroup);
                    
                    if (elements.length > 0) {
                        // Procesar cada elemento encontrado
                        for (const element of elements) {
                            // Evitar procesar el mismo elemento dos veces
                            if (processedElements.has(element)) continue;
                            processedElements.add(element);
                            
                            // Calcular puntuación
                            const score = calculateConversationScore(element);
                            
                            // Actualizar mejor contenedor si encontramos uno con mayor puntuación
                            if (score > bestScore) {
                                bestConversationContainer = element;
                                bestScore = score;
                                bestSelector = selectorGroup;
                            }
                        }
                    }
                    
                    // Si encontramos un contenedor con buena puntuación, no seguir buscando
                    if (bestScore > 1000) break;
                } catch (e) {
                    logger.warn(`⚠️ Error procesando selector ${selectorGroup}:`, e);
                }
            }
            
            // Si encontramos un buen contenedor de conversación
            if (bestConversationContainer && bestScore > 200) {
                logger.debug(`💬 Conversación detectada usando selector: ${bestSelector} (puntuación: ${bestScore})`);
                
                // Intentar extraer mensajes individuales con un selector combinado optimizado
                const messageSelectors = '.message, .chat-message, .conversation-message, .bubble, .chat-bubble, .message-bubble, ' +
                                       '.chat-item, .message-item, .conversation-item, li, .message-row, .chat-row';
        
        const messageElements = bestConversationContainer.querySelectorAll(messageSelectors);
        
        // Usar requestAnimationFrame para procesar mensajes sin bloquear el hilo principal
        const processMessages = () => {
            return new Promise(resolveMessages => {
                requestAnimationFrame(() => {
                    // Procesar mensajes en lotes para mejor rendimiento
                    const allMessages = Array.from(messageElements);
                    const batchSize = 10;
                    const totalBatches = Math.ceil(allMessages.length / batchSize);
                    let messages = [];
                    
                    // Función para procesar un lote de mensajes
                    const processBatch = (batchIndex) => {
                        if (batchIndex >= totalBatches) {
                            // Filtrar mensajes con contenido significativo
                            messages = messages.filter(text => text && text.length > 10);
                            resolveMessages(messages);
                            return;
                        }
                        
                        const startIdx = batchIndex * batchSize;
                        const endIdx = Math.min(startIdx + batchSize, allMessages.length);
                        const batch = allMessages.slice(startIdx, endIdx);
                        
                        // Procesar cada mensaje del lote
                        for (const el of batch) {
                            const text = el.innerText || el.textContent || '';
                            messages.push(text.trim());
                        }
                        
                        // Procesar el siguiente lote en el siguiente frame
                        requestAnimationFrame(() => processBatch(batchIndex + 1));
                    };
                    
                    // Iniciar procesamiento por lotes
                    processBatch(0);
                });
            });
        };
        
        // Procesar mensajes y resolver la promesa principal
        processMessages().then(messages => {
            // Si encontramos mensajes individuales
            if (messages.length > 2) { // Al menos 3 mensajes para considerarlo válido
                logger.debug(`📩 ${messages.length} mensajes individuales encontrados`);
                
                // Determinar si los mensajes tienen un formato especial (detectar patrones)
                const hasDatePatterns = messages.some(msg => /\d{1,2}[:\/]\d{1,2}/.test(msg));
                const hasNamePatterns = messages.some(msg => /^[A-Z][a-z]+:/.test(msg));
                
                // Formatear mensajes con prefijos según el patrón detectado
                let formattedMessages = messages;
                
                // Si no hay patrones claros, añadir prefijos para mejorar legibilidad
                if (!hasDatePatterns && !hasNamePatterns) {
                    // Intentar detectar si hay alternancia de mensajes (conversación)
                    const messagePositions = Array.from(messageElements).map(el => {
                        const rect = el.getBoundingClientRect();
                        return rect.left; // Posición horizontal
                    });
                    
                    // Calcular si hay al menos dos posiciones distintas (izquierda/derecha)
                    const uniquePositions = new Set(messagePositions.map(pos => Math.round(pos / 10) * 10));
                    const hasAlternatingPositions = uniquePositions.size > 1;
                    
                    if (hasAlternatingPositions) {
                        // Formatear con prefijos alternando entre emisor y receptor
                        formattedMessages = messages.map((msg, i) => {
                            const isEven = i % 2 === 0;
                            return `${isEven ? '👤 ' : '🧑‍💼 '}${msg}`;
                        });
                    } else {
                        // Usar guiones para listar mensajes
                        formattedMessages = messages.map(msg => `- ${msg}`);
                    }
                }
                
                // Limitar a un número razonable de mensajes (últimos 20)
                if (formattedMessages.length > 20) {
                    formattedMessages = formattedMessages.slice(formattedMessages.length - 20);
                    const result = `Conversación detectada (últimos 20 mensajes):\n${formattedMessages.join('\n\n---\n\n')}`;
                    resolve(result);
                } else {
                    const result = `Conversación detectada (${formattedMessages.length} mensajes):\n${formattedMessages.join('\n\n---\n\n')}`;
                    resolve(result);
                }
            } else {
                // Si no pudimos extraer mensajes individuales, usar el contenedor completo
                const bestConversationText = bestConversationContainer.innerText || bestConversationContainer.textContent || '';
                const result = `Conversación detectada:\n${bestConversationText.trim().substring(0, 5000)}`;
                resolve(result);
            }
        });
        
        return; // La resolución se maneja en la promesa
    }
    
    // Si no se encontró conversación específica, buscar patrones de texto de forma más eficiente
    // Usar un worker para no bloquear el hilo principal
    const detectConversationPatterns = () => {
        return new Promise(resolvePatterns => {
            // Usar requestIdleCallback para ejecutar en tiempo inactivo
            const idleCallback = window.requestIdleCallback || ((callback) => setTimeout(callback, 1));
            
            idleCallback(() => {
                try {
                    // Patrones de conversación optimizados en una sola expresión regular
                    const conversationPattern = new RegExp(
                        '(hola|hello|hi|buenos días|good morning|' +
                        'gracias|thank you|thanks|' +
                        '¿|\?|\.|' +
                        'cliente|customer|usuario|user|' +
                        'chat|mensaje|message|conversación|conversation)', 'i'
                    );
                    
                    // Usar un conjunto de selectores más específicos para mejor rendimiento
                    const selectors = [
                        // Elementos con alta probabilidad de contener mensajes
                        'div.message', 'p.message', 'div.chat-message', 'p.chat-message',
                        // Elementos con clases relacionadas con conversaciones
                        '[class*="message"]', '[class*="chat"]', '[class*="conversation"]',
                        // Elementos genéricos con tamaño razonable (limitar a los más probables)
                        'div > p', 'li > p', '.content > p', '.main > p'
                    ];
                    
                    // Combinar todos los selectores en uno solo para una sola consulta DOM
                    const combinedSelector = selectors.join(', ');
                    const possibleElements = document.querySelectorAll(combinedSelector);
                    
                    // Usar un Set para evitar duplicados
                    const uniqueMessages = new Set();
                    
                    // Procesar elementos en lotes para mejor rendimiento
                    const batchSize = 20;
                    const totalElements = Math.min(possibleElements.length, 200); // Limitar a 200 elementos
                    
                    // Función para procesar un lote de elementos
                    const processBatch = (startIndex) => {
                        if (startIndex >= totalElements || uniqueMessages.size >= 10) {
                            // Convertir Set a Array para el resultado final
                            const possibleMessages = Array.from(uniqueMessages);
                            resolvePatterns(possibleMessages);
                            return;
                        }
                        
                        const endIndex = Math.min(startIndex + batchSize, totalElements);
                        
                        // Procesar este lote
                        for (let i = startIndex; i < endIndex; i++) {
                            const el = possibleElements[i];
                            
                            // Verificar si el elemento es visible
                            const rect = el.getBoundingClientRect();
                            if (rect.width === 0 || rect.height === 0) continue;
                            
                            const text = el.innerText || el.textContent || '';
                            const trimmedText = text.trim();
                            
                            // Filtrar por longitud y patrón de conversación
                            if (trimmedText.length >= 30 && 
                                trimmedText.length <= 500 && 
                                conversationPattern.test(trimmedText)) {
                                uniqueMessages.add(trimmedText);
                                
                                // Limitar a 10 mensajes
                                if (uniqueMessages.size >= 10) break;
                            }
                        }
                        
                        // Procesar el siguiente lote en el siguiente frame
                        requestAnimationFrame(() => processBatch(endIndex));
                    };
                    
                    // Iniciar procesamiento por lotes
                    processBatch(0);
                    
                } catch (error) {
                    logger.warn('❌ Error al detectar patrones de conversación:', error);
                    resolvePatterns([]);
                }
            });
        });
    };
    
    // Detectar patrones y resolver la promesa principal
    detectConversationPatterns().then(possibleMessages => {
        if (possibleMessages.length > 0) {
            const endTime = performance.now();
            logger.debug(`⏱️ Detección de patrones de conversación completada en ${(endTime - startTime).toFixed(2)}ms`);
            resolve(`Posible conversación detectada:\n${possibleMessages.join('\n\n---\n\n')}`);
        } else {
            const endTime = performance.now();
            logger.debug(`⏱️ No se encontró contenido de conversación (${(endTime - startTime).toFixed(2)}ms)`);
            resolve(null);
        }
    });
});
}
}

/**
 * Extrae información específica de CRM de la página
 * @returns {Promise<string|null>} Promesa con información de CRM formateada o null si no se encuentra
 */
/**
 * Extrae información específica de CRM de la página
 * @returns {Promise<string|null>} Promesa con información de CRM formateada o null si no se encuentra
 */
function extractCRMInfo() {
    return new Promise(resolve => {
        try {
            const startTime = performance.now();
            const crmInfo = [];
            
            // Usar un Map para categorizar la información de CRM
            const crmDataMap = new Map([
                ['ids', []],       // IDs de entidades
                ['customer', []],  // Información de cliente
                ['status', []],    // Estados y etapas
                ['dates', []],     // Fechas relevantes
                ['metrics', []]    // Métricas y valores
            ]);
            
            // Buscar ID de cliente/conversación en la URL (más rápido que DOM)
            const urlPatterns = [
                { regex: /\/conversation\/([\w-]+)/i, label: "ID de conversación", category: 'ids' },
                { regex: /\/chat\/([\w-]+)/i, label: "ID de chat", category: 'ids' },
                { regex: /\/ticket\/([\w-]+)/i, label: "ID de ticket", category: 'ids' },
                { regex: /\/case\/([\w-]+)/i, label: "ID de caso", category: 'ids' },
                { regex: /\/customer\/([\w-]+)/i, label: "ID de cliente", category: 'ids' },
                { regex: /\/lead\/([\w-]+)/i, label: "ID de lead", category: 'ids' },
                { regex: /\/contact\/([\w-]+)/i, label: "ID de contacto", category: 'ids' },
                { regex: /\/opportunity\/([\w-]+)/i, label: "ID de oportunidad", category: 'ids' },
                { regex: /\/deal\/([\w-]+)/i, label: "ID de negocio", category: 'ids' },
                { regex: /\/account\/([\w-]+)/i, label: "ID de cuenta", category: 'ids' },
                { regex: /\/(\d{5,})/i, label: "Posible ID numérico", category: 'ids' }
            ];
            
            // Procesar todos los patrones de URL de una vez (esto es muy rápido)
            const currentUrl = window.location.href;
            for (const pattern of urlPatterns) {
                const match = currentUrl.match(pattern.regex);
                if (match && match[1]) {
                    crmDataMap.get('ids').push(`${pattern.label}: ${match[1]}`);
                }
            }
            
            // Agrupar todos los selectores de atributos para una sola consulta DOM
            const attributeSelectors = [
                // Selectores de ID
                { selector: '[data-conversation-id]', attribute: 'data-conversation-id', label: "ID de conversación", category: 'ids' },
                { selector: '[data-chat-id]', attribute: 'data-chat-id', label: "ID de chat", category: 'ids' },
                { selector: '[data-ticket-id]', attribute: 'data-ticket-id', label: "ID de ticket", category: 'ids' },
                { selector: '[data-case-id]', attribute: 'data-case-id', label: "ID de caso", category: 'ids' },
                { selector: '[data-customer-id]', attribute: 'data-customer-id', label: "ID de cliente", category: 'ids' },
                { selector: '[data-lead-id]', attribute: 'data-lead-id', label: "ID de lead", category: 'ids' },
                { selector: '[data-contact-id]', attribute: 'data-contact-id', label: "ID de contacto", category: 'ids' },
                { selector: '[data-opportunity-id]', attribute: 'data-opportunity-id', label: "ID de oportunidad", category: 'ids' },
                { selector: '[data-deal-id]', attribute: 'data-deal-id', label: "ID de negocio", category: 'ids' },
                { selector: '[data-account-id]', attribute: 'data-account-id', label: "ID de cuenta", category: 'ids' },
                
                // Información de cliente
                { selector: '.customer-name, .client-name, [data-customer-name]', label: "Nombre de cliente", attribute: 'data-customer-name', category: 'customer' },
                { selector: '.customer-email, .client-email, [data-customer-email]', label: "Email de cliente", attribute: 'data-customer-email', category: 'customer' },
                { selector: '.customer-phone, .client-phone, [data-customer-phone]', label: "Teléfono de cliente", attribute: 'data-customer-phone', category: 'customer' },
                { selector: '.case-subject, .ticket-subject, [data-case-subject], [data-ticket-subject]', label: "Asunto", attribute: 'data-case-subject', category: 'customer' },
                { selector: '.customer-company, .client-company, [data-customer-company]', label: "Empresa", attribute: 'data-customer-company', category: 'customer' },
                
                // Estados y etapas
                { selector: '.status, [data-status]', label: "Estado", attribute: 'data-status', category: 'status' },
                { selector: '.stage, [data-stage]', label: "Etapa", attribute: 'data-stage', category: 'status' },
                { selector: '.priority, [data-priority]', label: "Prioridad", attribute: 'data-priority', category: 'status' },
                { selector: '.progress, [data-progress]', label: "Progreso", attribute: 'data-progress', category: 'status' },
                
                // Fechas relevantes
                { selector: '.conversation-date, .chat-date, .message-date', label: "Fecha de conversación", category: 'dates' },
                { selector: '.created-date, .creation-date, [data-created]', label: "Fecha de creación", attribute: 'data-created', category: 'dates' },
                { selector: '.updated-date, .last-update, [data-updated]', label: "Última actualización", attribute: 'data-updated', category: 'dates' },
                { selector: '.due-date, [data-due]', label: "Fecha de vencimiento", attribute: 'data-due', category: 'dates' },
                
                // Métricas
                { selector: '.value, [data-value]', label: "Valor", attribute: 'data-value', category: 'metrics' },
                { selector: '.amount, [data-amount]', label: "Monto", attribute: 'data-amount', category: 'metrics' },
                { selector: '.score, [data-score]', label: "Puntuación", attribute: 'data-score', category: 'metrics' }
            ];
            
            // Crear un Set para evitar procesar elementos duplicados
            const processedElements = new Set();
            
            // Procesar selectores en lotes para mejor rendimiento
            const processBatchedSelectors = () => {
                return new Promise(resolveSelectors => {
                    // Usar requestIdleCallback para no bloquear el hilo principal
                    const idleCallback = window.requestIdleCallback || ((callback) => setTimeout(callback, 1));
                    
                    idleCallback(() => {
                        try {
                            // Combinar selectores por categoría para reducir consultas DOM
                            const selectorsByCategory = new Map();
                            
                            // Agrupar selectores por categoría
                            for (const info of attributeSelectors) {
                                const category = info.category || 'customer';
                                if (!selectorsByCategory.has(category)) {
                                    selectorsByCategory.set(category, []);
                                }
                                selectorsByCategory.get(category).push(info);
                            }
                            
                            // Procesar cada categoría en paralelo
                            const categoryPromises = [];
                            
                            for (const [category, selectors] of selectorsByCategory.entries()) {
                                // Crear una promesa para cada categoría
                                const categoryPromise = new Promise(resolveCat => {
                                    requestAnimationFrame(() => {
                                        // Combinar todos los selectores de esta categoría
                                        const combinedSelector = selectors.map(s => s.selector).join(', ');
                                        const elements = document.querySelectorAll(combinedSelector);
                                        
                                        // Limitar el número de elementos a procesar
                                        const maxElementsToProcess = Math.min(elements.length, 50);
                                        
                                        // Procesar elementos en lotes
                                        const batchSize = 10;
                                        const totalBatches = Math.ceil(maxElementsToProcess / batchSize);
                                        
                                        // Función para procesar un lote de elementos
                                        const processBatch = (batchIndex) => {
                                            if (batchIndex >= totalBatches) {
                                                resolveCat();
                                                return;
                                            }
                                            
                                            const startIdx = batchIndex * batchSize;
                                            const endIdx = Math.min(startIdx + batchSize, maxElementsToProcess);
                                            
                                            // Procesar este lote
                                            for (let i = startIdx; i < endIdx; i++) {
                                                const element = elements[i];
                                                
                                                // Evitar procesar el mismo elemento dos veces
                                                if (processedElements.has(element)) continue;
                                                processedElements.add(element);
                                                
                                                // Encontrar qué selector coincide con este elemento
                                                for (const selectorInfo of selectors) {
                                                    if (element.matches(selectorInfo.selector)) {
                                                        let value = '';
                                                        
                                                        // Intentar obtener el valor del atributo si está especificado
                                                        if (selectorInfo.attribute && element.hasAttribute(selectorInfo.attribute)) {
                                                            value = element.getAttribute(selectorInfo.attribute);
                                                        } else {
                                                            // De lo contrario, usar el texto del elemento
                                                            value = element.innerText || element.textContent || '';
                                                        }
                                                        
                                                        // Añadir a la categoría correspondiente si encontramos un valor válido
                                                        if (value && value.trim()) {
                                                            crmDataMap.get(category).push(`${selectorInfo.label}: ${value.trim()}`);
                                                        }
                                                    }
                                                }
                                            }
                                            
                                            // Procesar el siguiente lote en el siguiente frame
                                            requestAnimationFrame(() => processBatch(batchIndex + 1));
                                        };
                                        
                                        // Iniciar procesamiento por lotes
                                        processBatch(0);
                                    });
                                });
                                
                                categoryPromises.push(categoryPromise);
                            }
                            
                            // Esperar a que todas las categorías se procesen
                            Promise.all(categoryPromises).then(() => {
                                resolveSelectors();
                            });
                            
                        } catch (error) {
                            logger.warn('❌ Error al procesar selectores de CRM:', error);
                            resolveSelectors();
                        }
                    });
                });
            };
            
            // Buscar información adicional en elementos con etiquetas específicas
            const processLabeledInfo = () => {
                return new Promise(resolveLabels => {
                    requestAnimationFrame(() => {
                        try {
                            // Selectores para elementos con etiquetas
                            const labeledInfoSelectors = [
                                // Selectores para elementos con etiquetas
                                'label, .label, .field-label, .form-label',
                                // Selectores para elementos con estructura de clave-valor
                                '.key-value, .info-item, .detail-item, .field-item'
                            ];
                            
                            // Combinar todos los selectores en uno solo
                            const combinedSelector = labeledInfoSelectors.join(', ');
                            const labelElements = document.querySelectorAll(combinedSelector);
                            
                            // Limitar el número de elementos a procesar
                            const maxLabelsToProcess = Math.min(labelElements.length, 30);
                            const labeledInfo = [];
                            
                            // Procesar elementos en lotes
                            const batchSize = 10;
                            const totalBatches = Math.ceil(maxLabelsToProcess / batchSize);
                            
                            // Función para procesar un lote de etiquetas
                            const processBatch = (batchIndex) => {
                                if (batchIndex >= totalBatches) {
                                    // Añadir información etiquetada a las categorías correspondientes
                                    for (const info of labeledInfo) {
                                        // Categorizar según el texto de la etiqueta
                                        const label = info.split(':')[0].toLowerCase();
                                        
                                        if (/id|código|code|reference|referencia/.test(label)) {
                                            crmDataMap.get('ids').push(info);
                                        } else if (/cliente|customer|contact|contacto|nombre|name|email|correo|teléfono|phone|asunto|subject/.test(label)) {
                                            crmDataMap.get('customer').push(info);
                                        } else if (/estado|status|etapa|stage|fase|phase|prioridad|priority|progreso|progress/.test(label)) {
                                            crmDataMap.get('status').push(info);
                                        } else if (/fecha|date|creación|creation|actualización|update|vencimiento|due/.test(label)) {
                                            crmDataMap.get('dates').push(info);
                                        } else if (/valor|value|monto|amount|precio|price|costo|cost|puntuación|score/.test(label)) {
                                            crmDataMap.get('metrics').push(info);
                                        } else {
                                            // Si no se puede categorizar, añadir a información de cliente
                                            crmDataMap.get('customer').push(info);
                                        }
                                    }
                                    
                                    resolveLabels();
                                    return;
                                }
                                
                                const startIdx = batchIndex * batchSize;
                                const endIdx = Math.min(startIdx + batchSize, maxLabelsToProcess);
                                
                                // Procesar este lote
                                for (let i = startIdx; i < endIdx; i++) {
                                    const element = labelElements[i];
                                    
                                    // Evitar procesar el mismo elemento dos veces
                                    if (processedElements.has(element)) continue;
                                    processedElements.add(element);
                                    
                                    const labelText = element.innerText || element.textContent || '';
                                    
                                    // Verificar si este elemento tiene una etiqueta relevante
                                    if (labelText && labelText.length < 50) {
                                        // Buscar el valor asociado (siguiente elemento hermano o hijo)
                                        let valueElement = element.nextElementSibling;
                                        
                                        // Si no hay hermano siguiente, buscar dentro del elemento actual
                                        if (!valueElement || !(valueElement.innerText || valueElement.textContent)) {
                                            valueElement = element.querySelector('input, select, .value, span:not(.label)');
                                        }
                                        
                                        // Si encontramos un elemento de valor
                                        if (valueElement) {
                                            const valueText = valueElement.value || valueElement.innerText || valueElement.textContent || '';
                                            
                                            if (valueText && valueText.trim()) {
                                                labeledInfo.push(`${labelText.trim()}: ${valueText.trim()}`);
                                            }
                                        }
                                    }
                                }
                                
                                // Procesar el siguiente lote en el siguiente frame
                                requestAnimationFrame(() => processBatch(batchIndex + 1));
                            };
                            
                            // Iniciar procesamiento por lotes
                            processBatch(0);
                            
                        } catch (error) {
                            logger.warn('❌ Error al procesar información etiquetada:', error);
                            resolveLabels();
                        }
                    });
                });
            };
            
            // Procesar toda la información en paralelo con un timeout
            Promise.race([
                Promise.all([processBatchedSelectors(), processLabeledInfo()]),
                new Promise(r => setTimeout(() => r('timeout'), 3000)) // Timeout de 3 segundos
            ])
            .then((result) => {
                if (result === 'timeout') {
                    logger.warn('⚠️ Timeout al extraer información CRM');
                }
                
                // Combinar toda la información categorizada
                for (const [category, items] of crmDataMap.entries()) {
                    if (items.length > 0) {
                        // Eliminar duplicados
                        const uniqueItems = [...new Set(items)];
                        
                        // Añadir los IDs de la URL al principio
                        if (category === 'ids') {
                            crmInfo.push(...uniqueItems);
                        } else {
                            // Añadir encabezado de categoría y elementos
                            const categoryTitle = {
                                'customer': '👤 Información de Cliente',
                                'status': '🔄 Estado y Etapa',
                                'dates': '📅 Fechas',
                                'metrics': '📊 Métricas'
                            }[category];
                            
                            if (uniqueItems.length > 0) {
                                crmInfo.push(`\n${categoryTitle}:`);
                                crmInfo.push(...uniqueItems.map(item => `  ${item}`));
                            }
                        }
                    }
                }
                
                const endTime = performance.now();
                logger.debug(`⏱️ Extracción de información CRM completada en ${(endTime - startTime).toFixed(2)}ms`);
                
                // Devolver la información de CRM formateada si encontramos algo
                if (crmInfo.length > 0) {
                    resolve(`Información de CRM:\n${crmInfo.join('\n')}`);
                } else {
                    resolve(null);
                }
            })
            .catch(error => {
                logger.warn('❌ Error al extraer información CRM:', error);
                resolve(null);
            });
        } catch (error) {
            logger.warn('❌ Error general al extraer información CRM:', error);
            resolve(null);
        }
    });
}

// Inicializar cuando el DOM esté listo
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initContentScript);
} else {
    // El DOM ya está listo
    initContentScript();
}

logger.info("✅ Content script completamente cargado y configurado");


