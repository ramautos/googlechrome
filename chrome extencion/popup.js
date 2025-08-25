// popup.js - Controlador principal de la extensión Cloud CRM
console.log('🔍 POPUP.JS CARGADO - INICIO');

// Variable para almacenar el contenido HTML actual del resumen
let currentSummaryHTML = '';
let historialConsultas = [];
let webhookUrl = '';
let loaderInterval = null;
let loaderSeconds = 0;

console.log('🔍 VARIABLES GLOBALES DEFINIDAS');

// Verificar que chrome.windows está disponible
if (chrome.windows) {
    console.log('✅ chrome.windows disponible');
} else {
    console.error('❌ chrome.windows NO disponible');
}

document.addEventListener('DOMContentLoaded', function() {
    console.log('🔍 DOMContentLoaded DISPARADO - APP CLOUDE CRM iniciado');
    
    // Referencias a elementos principales
    console.log('🔍 Obteniendo referencias a elementos...');
    const resumirChatBtn = document.getElementById('resumirChatBtn');
    const crearSpeechBtn = document.getElementById('crearSpeechBtn');
    const historialBtn = document.getElementById('historialBtn');
    const historyList = document.getElementById('historyList');
    const closeHistoryList = document.getElementById('closeHistoryList');
    const historyListContent = document.getElementById('historyListContent');
    const configBtn = document.getElementById('configBtn');
    
    console.log('🔍 Elementos encontrados:', {
        resumirChatBtn: !!resumirChatBtn,
        crearSpeechBtn: !!crearSpeechBtn,
        historialBtn: !!historialBtn,
        configBtn: !!configBtn
    });
    
    // Referencias al modal de configuración
    const configOverlay = document.getElementById('configOverlay');
    const closeConfigBtn = document.getElementById('closeConfigBtn');
    const webhookUrlInput = document.getElementById('webhookUrl');
    const testWebhookBtn = document.getElementById('testWebhookBtn');
    const saveConfigBtn = document.getElementById('saveConfigBtn');
    const configStatus = document.getElementById('configStatus');
    
    // Referencias al modal de resumen
    const modalOverlay = document.getElementById('modalOverlay');
    const closeBtn = document.getElementById('closeBtn');
    const summaryContent = document.getElementById('summaryContent');
    
    // Referencias a botones del modal (4 botones post-webhook según especificaciones)
    const btnCrearNota = document.getElementById('btnCrearNota');
    const btnCrearTarea = document.getElementById('btnCrearTarea');
    const btnCopiar = document.getElementById('btnCopiar');
    const btnEnviarEmail = document.getElementById('btnEnviarEmail');
    
    // Cargar historial y configuración desde el almacenamiento local
    console.log('🔍 Cargando configuración...');
    cargarHistorial();
    cargarConfiguracion();
    
    // ===== EVENT LISTENERS BOTONES PRINCIPALES =====
    console.log('🔍 Configurando event listeners...');
    
    if (resumirChatBtn) {
        console.log('🔍 Configurando listener para Resumir Chat');
        resumirChatBtn.addEventListener('click', function() {
            console.log('🚀 CLICK - Resumiendo chat...');
            try {
                enviarWebhook('resumir');
            } catch (error) {
                console.error('🔍 Error en enviarWebhook:', error);
            }
        });
    } else {
        console.error('🔍 ERROR: resumirChatBtn no encontrado');
    }
    
    if (crearSpeechBtn) {
        console.log('🔍 Configurando listener para Crear Speech');
        crearSpeechBtn.addEventListener('click', function() {
            console.log('🚀 CLICK - Creando speech de venta...');
            try {
                enviarWebhook('crear speech de venta');
            } catch (error) {
                console.error('🔍 Error en enviarWebhook:', error);
            }
        });
    } else {
        console.error('🔍 ERROR: crearSpeechBtn no encontrado');
    }
    
    if (historialBtn) {
        console.log('🔍 Configurando listener para Historial');
        historialBtn.addEventListener('click', function() {
            console.log('🚀 CLICK - Mostrando historial...');
            try {
                toggleHistorial();
            } catch (error) {
                console.error('🔍 Error en toggleHistorial:', error);
            }
        });
    } else {
        console.error('🔍 ERROR: historialBtn no encontrado');
    }
    
    if (closeHistoryList) {
        console.log('🔍 Configurando listener para cerrar historial');
        closeHistoryList.addEventListener('click', function() {
            console.log('🚀 CLICK - Cerrando historial...');
            historyList.style.display = 'none';
        });
    }
    
    if (configBtn) {
        console.log('🔍 Configurando listener para Configuración');
        configBtn.addEventListener('click', function() {
            console.log('🚀 CLICK - Abriendo configuración...');
            try {
                abrirConfiguracion();
            } catch (error) {
                console.error('🔍 Error en abrirConfiguracion:', error);
            }
        });
    } else {
        console.error('🔍 ERROR: configBtn no encontrado');
    }
    
    
    // ===== EVENT LISTENERS MODAL DE CONFIGURACIÓN =====
    
    if (closeConfigBtn) {
        closeConfigBtn.addEventListener('click', function() {
            cerrarConfiguracion();
        });
    }
    
    if (saveConfigBtn) {
        saveConfigBtn.addEventListener('click', function() {
            guardarConfiguracion();
        });
    }
    
    if (testWebhookBtn) {
        testWebhookBtn.addEventListener('click', function() {
            probarWebhook();
        });
    }
    
    // ===== EVENT LISTENERS MODAL =====
    
    if (closeBtn) {
        closeBtn.addEventListener('click', function() {
            cerrarModal();
        });
    }
    
    /**
     * Cierra el modal y vuelve al menú principal
     */
    function cerrarModal() {
        const modalOverlay = document.getElementById('modalOverlay');
        const compactView = document.getElementById('compactView');
        
        if (modalOverlay) {
            // Remover clase show primero
            modalOverlay.classList.remove('show');
            // Remover clase modal-active del body
            document.body.classList.remove('modal-active');
            // Luego ocultar después de la transición
            setTimeout(() => {
                modalOverlay.style.display = 'none';
            }, 300);
        }
        
        if (compactView) {
            compactView.style.display = 'block';
        }
    }
    
    // ===== EVENT LISTENERS BOTONES DEL MODAL (4 botones post-webhook) =====
    
    if (btnCrearNota) {
        btnCrearNota.addEventListener('click', function() {
            console.log('Creando nota...');
            enviarWebhookModal('crear_nota');
        });
    }
    
    if (btnCrearTarea) {
        btnCrearTarea.addEventListener('click', function() {
            console.log('Creando tarea...');
            enviarWebhookModal('crear_tarea');
        });
    }
    
    if (btnCopiar) {
        btnCopiar.addEventListener('click', function() {
            console.log('Copiando contenido...');
            copiarContenidoModal();
        });
    }
    
    if (btnEnviarEmail) {
        btnEnviarEmail.addEventListener('click', function() {
            console.log('Enviando por email...');
            enviarPorEmailModal();
        });
    }
    
    // ===== FUNCIONES DE LOADER =====
    
    /**
     * Muestra el loader con contador de segundos y barra de progreso
     * @param {string} mensaje - Mensaje a mostrar en el loader
     * @param {string} tipo - Tipo de loader ('normal', 'retry', 'processing')
     */
    function mostrarLoader(mensaje, tipo = 'normal') {
        // Crear overlay de loader si no existe
        let loader = document.getElementById('loaderOverlay');
        if (!loader) {
            loader = document.createElement('div');
            loader.id = 'loaderOverlay';
            loader.className = 'loader-overlay';
            loader.innerHTML = `
                <div class="loader-content">
                    <div class="loader-icon" id="loaderIcon">
                        <div class="spinner"></div>
                    </div>
                    <div class="loader-text" id="loaderText">Procesando...</div>
                    <div class="loader-progress" id="loaderProgress">
                        <div class="progress-bar" id="progressBar"></div>
                    </div>
                    <div class="loader-counter" id="loaderCounter">0 segundos</div>
                    <div class="loader-status" id="loaderStatus"></div>
                    <button class="loader-cancel" id="loaderCancel" style="display: none;">❌ Cancelar</button>
                </div>
            `;
            document.body.appendChild(loader);
            
            // Agregar evento de cancelación
            document.getElementById('loaderCancel').addEventListener('click', cancelarWebhook);
        }
        
        const loaderText = document.getElementById('loaderText');
        const loaderCounter = document.getElementById('loaderCounter');
        const loaderStatus = document.getElementById('loaderStatus');
        const loaderIcon = document.getElementById('loaderIcon');
        const progressBar = document.getElementById('progressBar');
        const cancelBtn = document.getElementById('loaderCancel');
        
        // Configurar según el tipo
        loaderText.textContent = mensaje;
        loaderSeconds = 0;
        loaderCounter.textContent = '0 segundos';
        loader.style.display = 'flex';
        
        // Configurar icono según tipo
        switch(tipo) {
            case 'retry':
                loaderIcon.innerHTML = '<div class="spinner retry-spinner"></div>';
                loaderStatus.textContent = 'Reintentando conexión...';
                cancelBtn.style.display = 'block';
                break;
            case 'processing':
                loaderIcon.innerHTML = '<div class="spinner processing-spinner"></div>';
                loaderStatus.textContent = 'Analizando contenido...';
                break;
            default:
                loaderIcon.innerHTML = '<div class="spinner"></div>';
                loaderStatus.textContent = 'Conectando con servidor...';
        }
        
        // Deshabilitar botones principales con animación
        document.querySelectorAll('.main-btn, .history-btn, .secondary-btn').forEach((btn, index) => {
            setTimeout(() => {
                btn.disabled = true;
                btn.style.opacity = '0.6';
                btn.style.transform = 'scale(0.95)';
            }, index * 50);
        });
        
        // Iniciar contador y barra de progreso
        let progress = 0;
        loaderInterval = setInterval(() => {
            loaderSeconds++;
            loaderCounter.textContent = loaderSeconds + ' segundo' + (loaderSeconds === 1 ? '' : 's');
            
            // Simular progreso (más realista)
            if (loaderSeconds <= 5) {
                progress = Math.min(progress + Math.random() * 15, 60);
            } else if (loaderSeconds <= 10) {
                progress = Math.min(progress + Math.random() * 8, 80);
            } else {
                progress = Math.min(progress + Math.random() * 2, 90);
            }
            
            progressBar.style.width = progress + '%';
            
            // Actualizar estado según tiempo transcurrido
            if (loaderSeconds > 10 && tipo !== 'retry') {
                loaderStatus.textContent = 'Procesamiento más largo de lo esperado...';
                cancelBtn.style.display = 'block';
            } else if (loaderSeconds > 20) {
                loaderStatus.textContent = 'Verificando respuesta del servidor...';
            }
        }, 1000);
        
        // Auto-mostrar botón cancelar después de 15 segundos
        setTimeout(() => {
            if (loaderInterval) {
                cancelBtn.style.display = 'block';
            }
        }, 15000);
    }
    
    /**
     * Actualiza el progreso del loader
     * @param {number} porcentaje - Porcentaje de progreso (0-100)
     * @param {string} estado - Estado actual del proceso
     */
    function actualizarProgressLoader(porcentaje, estado) {
        const progressBar = document.getElementById('progressBar');
        const loaderStatus = document.getElementById('loaderStatus');
        
        if (progressBar) {
            progressBar.style.width = porcentaje + '%';
        }
        
        if (loaderStatus && estado) {
            loaderStatus.textContent = estado;
        }
    }
    
    /**
     * Oculta el loader y habilita botones
     */
    function ocultarLoader() {
        const loader = document.getElementById('loaderOverlay');
        if (loader) {
            // Completar la barra de progreso
            const progressBar = document.getElementById('progressBar');
            if (progressBar) {
                progressBar.style.width = '100%';
            }
            
            // Animación de salida
            setTimeout(() => {
                loader.style.opacity = '0';
                setTimeout(() => {
                    loader.style.display = 'none';
                    loader.style.opacity = '1';
                }, 300);
            }, 500);
        }
        
        // Habilitar botones principales con animación
        document.querySelectorAll('.main-btn, .history-btn, .secondary-btn').forEach((btn, index) => {
            setTimeout(() => {
                btn.disabled = false;
                btn.style.opacity = '1';
                btn.style.transform = 'scale(1)';
            }, index * 50);
        });
        
        // Detener contador
        if (loaderInterval) {
            clearInterval(loaderInterval);
            loaderInterval = null;
        }
    }
    
    /**
     * Cancela la operación de webhook en curso
     */
    function cancelarWebhook() {
        ocultarLoader();
        mostrarNotificacion('⏹️ Operación cancelada por el usuario', 'info');
        
        // Aquí podrías agregar lógica adicional para cancelar requests en curso
        console.log('🚫 Webhook cancelado por el usuario');
    }
    
    /**
     * Muestra estados de botones más informativos
     * @param {string} accion - Acción que se está realizando
     */
    function mostrarEstadoBotones(accion) {
        const botones = {
            'resumir': document.getElementById('resumirChatBtn'),
            'crear speech de venta': document.getElementById('crearSpeechBtn')
        };
        
        // Restablecer todos los botones
        Object.values(botones).forEach(btn => {
            if (btn) {
                btn.classList.remove('btn-loading', 'btn-success', 'btn-error');
                const icon = btn.querySelector('.btn-icon');
                const text = btn.querySelector('.btn-text');
                
                if (icon && text) {
                    // Restaurar iconos originales
                    if (btn.id === 'resumirChatBtn') {
                        icon.textContent = '📝';
                        text.textContent = 'Resumir Chat';
                    } else if (btn.id === 'crearSpeechBtn') {
                        icon.textContent = '🎤';
                        text.textContent = 'Crear Speech de Venta';
                    }
                }
            }
        });
        
        // Mostrar estado del botón activo
        const botonActivo = botones[accion];
        if (botonActivo) {
            botonActivo.classList.add('btn-loading');
            const icon = botonActivo.querySelector('.btn-icon');
            const text = botonActivo.querySelector('.btn-text');
            
            if (icon && text) {
                icon.textContent = '⏳';
                text.textContent = 'Procesando...';
            }
        }
    }
    
    /**
     * Muestra estado de éxito en botón
     * @param {string} accion - Acción completada
     */
    function mostrarExitoBotones(accion) {
        const botones = {
            'resumir': document.getElementById('resumirChatBtn'),
            'crear speech de venta': document.getElementById('crearSpeechBtn')
        };
        
        const botonActivo = botones[accion];
        if (botonActivo) {
            botonActivo.classList.remove('btn-loading');
            botonActivo.classList.add('btn-success');
            
            const icon = botonActivo.querySelector('.btn-icon');
            const text = botonActivo.querySelector('.btn-text');
            
            if (icon && text) {
                icon.textContent = '✅';
                text.textContent = 'Completado';
            }
            
            // Restaurar después de 3 segundos
            setTimeout(() => {
                botonActivo.classList.remove('btn-success');
                if (botonActivo.id === 'resumirChatBtn') {
                    icon.textContent = '📝';
                    text.textContent = 'Resumir Chat';
                } else if (botonActivo.id === 'crearSpeechBtn') {
                    icon.textContent = '🎤';
                    text.textContent = 'Crear Speech de Venta';
                }
            }, 3000);
        }
    }
    
    // ===== FUNCIONES PRINCIPALES =====
    
    /**
     * Envía solicitud al webhook con la acción especificada
     * @param {string} accion - Tipo de acción (resumir o crear speech de venta)
     * @param {number} intentos - Número de intentos realizados
     */
    function enviarWebhook(accion, intentos = 0) {
        const maxIntentos = 3;
        
        // Verificar que esté configurado el webhook
        if (!webhookUrl) {
            mostrarNotificacion('❌ Configura primero la URL del webhook', 'error');
            abrirConfiguracion();
            return;
        }
        
        // Validar URL del webhook
        if (!isValidUrl(webhookUrl)) {
            mostrarNotificacion('❌ URL del webhook no válida', 'error');
            abrirConfiguracion();
            return;
        }
        
        // Obtener URL de la pestaña actual
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            if (!tabs || !tabs[0]) {
                mostrarNotificacion('❌ No se pudo obtener la pestaña actual', 'error');
                return;
            }
            
            const currentUrl = tabs[0].url;
            
            // Validar URL de la página
            if (!currentUrl || currentUrl.startsWith('chrome://') || currentUrl.startsWith('moz-extension://')) {
                mostrarNotificacion('❌ No se puede procesar esta página', 'error');
                return;
            }
            
            // Preparar datos según especificaciones
            let datos;
            if (accion === 'resumir') {
                datos = `resumir ${currentUrl}`;
            } else {
                datos = {
                    accion: accion,
                    url_completa: currentUrl,
                    timestamp: new Date().toISOString(),
                    user_agent: navigator.userAgent,
                    extension_version: chrome.runtime.getManifest().version
                };
            }
            
            // Mostrar loader con información de intentos
            const loaderMessage = intentos > 0 
                ? `Reintentando (${intentos + 1}/${maxIntentos}): ${accion}...`
                : `Procesando: ${accion}...`;
            const tipoLoader = intentos > 0 ? 'retry' : 'normal';
            mostrarLoader(loaderMessage, tipoLoader);
            
            // Mostrar estado en botones
            mostrarEstadoBotones(accion);
            
            // Enviar al background script
            const startTime = Date.now();
            chrome.runtime.sendMessage({
                tipo: 'webhook',
                url: webhookUrl,
                datos: datos,
                timeout: 30000
            }, function(response) {
                const endTime = Date.now();
                const duration = endTime - startTime;
                
                console.log(`Respuesta recibida en ${duration}ms:`, response);
                
                if (chrome.runtime.lastError) {
                    console.error('Error de runtime:', chrome.runtime.lastError);
                    manejarErrorWebhook(accion, 'Error de comunicación interna', intentos, maxIntentos);
                    return;
                }
                
                if (response && response.success) {
                    // Actualizar progreso a 100% antes de ocultar
                    actualizarProgressLoader(100, 'Completado exitosamente');
                    
                    // Mostrar éxito en botones
                    mostrarExitoBotones(accion);
                    
                    setTimeout(() => {
                        ocultarLoader();
                        console.log('✅ Procesando información exitosamente...');
                        procesarRespuestaWebhook(response.data, accion, currentUrl);
                    }, 1000);
                    
                    // Guardar estadísticas de éxito
                    guardarEstadisticaWebhook(accion, true, duration);
                } else {
                    console.error('❌ Error en respuesta:', response);
                    
                    // Guardar estadísticas de error
                    guardarEstadisticaWebhook(accion, false, duration, response?.error);
                    
                    manejarErrorWebhook(accion, response?.error || 'Error desconocido', intentos, maxIntentos);
                }
            });
        });
    }
    
    /**
     * Maneja errores de webhook y decide si reintentar
     * @param {string} accion - Acción que falló
     * @param {string} error - Mensaje de error
     * @param {number} intentos - Intentos realizados
     * @param {number} maxIntentos - Máximo número de intentos
     */
    function manejarErrorWebhook(accion, error, intentos, maxIntentos) {
        ocultarLoader();
        
        console.error(`Error en intento ${intentos + 1}:`, error);
        
        // Errores que no requieren reintento
        const erroresNoReintentar = [
            'URL del webhook no válida',
            'No se puede procesar esta página',
            'Webhook no configurado'
        ];
        
        const noReintentar = erroresNoReintentar.some(err => error.includes(err));
        
        if (intentos < maxIntentos - 1 && !noReintentar) {
            const tiempoEspera = (intentos + 1) * 2000; // 2s, 4s, 6s...
            
            mostrarNotificacion(`⏳ Reintentando en ${tiempoEspera/1000}s...`, 'info');
            
            setTimeout(() => {
                enviarWebhook(accion, intentos + 1);
            }, tiempoEspera);
        } else {
            // Error final
            const mensajeFinal = intentos >= maxIntentos - 1 
                ? `❌ Error después de ${maxIntentos} intentos: ${error}`
                : `❌ Error: ${error}`;
                
            mostrarNotificacion(mensajeFinal, 'error');
            
            // Sugerir acciones al usuario
            if (error.includes('network') || error.includes('fetch')) {
                setTimeout(() => {
                    mostrarNotificacion('💡 Verifica tu conexión a internet y la URL del webhook', 'info');
                }, 3000);
            }
        }
    }
    
    /**
     * Valida si una URL es válida
     * @param {string} url - URL a validar
     * @returns {boolean}
     */
    function isValidUrl(url) {
        try {
            const urlObj = new URL(url);
            return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
        } catch {
            return false;
        }
    }
    
    /**
     * Guarda estadísticas de uso del webhook
     * @param {string} accion - Acción realizada
     * @param {boolean} exito - Si fue exitosa
     * @param {number} duracion - Duración en ms
     * @param {string} error - Mensaje de error si aplica
     */
    function guardarEstadisticaWebhook(accion, exito, duracion, error = null) {
        const estadistica = {
            accion,
            exito,
            duracion,
            error,
            timestamp: new Date().toISOString(),
            url: webhookUrl
        };
        
        chrome.storage.local.get(['estadisticasWebhook'], function(result) {
            const estadisticas = result.estadisticasWebhook || [];
            estadisticas.unshift(estadistica);
            
            // Mantener solo las últimas 100 estadísticas
            if (estadisticas.length > 100) {
                estadisticas.splice(100);
            }
            
            chrome.storage.local.set({ estadisticasWebhook: estadisticas });
        });
    }
    
    /**
     * Procesa la respuesta HTML del webhook y abre la ventana (según especificaciones)
     * @param {string} htmlContent - Contenido HTML devuelto por el webhook
     * @param {string} accion - Tipo de acción realizada
     * @param {string} url - URL procesada
     */
    function procesarRespuestaWebhook(htmlContent, accion, url) {
        console.log('Procesando respuesta webhook:', {
            htmlContent: htmlContent ? htmlContent.substring(0, 100) + '...' : 'null',
            accion: accion,
            url: url
        });
        
        // Validación del contenido
        if (!htmlContent) {
            console.error('Contenido inválido:', htmlContent);
            mostrarNotificacion('❌ Formato de webhook inválido', 'error');
            return;
        }
        
        let processedContent = htmlContent;
        
        // Si viene como JSON array (como en tu ejemplo), extraer el campo html
        try {
            if (typeof htmlContent === 'string' && htmlContent.trim().startsWith('[')) {
                const jsonData = JSON.parse(htmlContent);
                if (Array.isArray(jsonData) && jsonData[0] && jsonData[0].html) {
                    processedContent = jsonData[0].html;
                    console.log('📦 JSON detectado, extrayendo campo html...');
                }
            }
        } catch (e) {
            console.log('📝 No es JSON, procesando como texto...');
        }
        
        // Si el contenido contiene Markdown (detectar por headers # o checkboxes [])
        if (processedContent.includes('# ') || processedContent.includes('## ') || processedContent.includes('- [')) {
            console.log('🎨 Contenido Markdown detectado, convirtiendo...');
            processedContent = convertirMarkdownAHTML(processedContent);
        }
        
        console.log('✅ Contenido procesado correctamente');
        console.log('CONTENIDO ANTES DE MOSTRAR:', processedContent);
        console.log('TIPO DE CONTENIDO:', typeof processedContent);
        currentSummaryHTML = processedContent;
        
        // Agregar al historial
        const consulta = {
            id: Date.now(),
            accion: accion,
            url: url,
            fecha: new Date().toISOString(),
            html: processedContent
        };
        
        agregarAlHistorial(consulta);
        
        // Mostrar el contenido en el modal interno
        abrirModalInterno(processedContent);
        
        mostrarNotificacion('✅ Información procesada correctamente', 'success');
    }
    
    /**
     * Convierte Markdown a HTML elegante con estilos modernos de agente IA
     * @param {string} markdownContent - Contenido en formato Markdown
     * @return {string} HTML formateado con estilos profesionales
     */
    function convertirMarkdownAHTML(markdownContent) {
        console.log('🎨 Convirtiendo Markdown a HTML elegante...');
        
        if (!markdownContent) return '';
        
        let html = markdownContent
            // Headers con estilos elegantes
            .replace(/^# (.*$)/gim, '<h1 class="analisis-h1">$1</h1>')
            .replace(/^## (.*$)/gim, '<h2 class="analisis-h2">$1</h2>')
            .replace(/^### (.*$)/gim, '<h3 class="analisis-h3">$1</h3>')
            .replace(/^#### (.*$)/gim, '<h4 class="analisis-h4">$1</h4>')
            
            // Checkboxes interactivos con contenido completo
            .replace(/- \[❌\] \*\*(.*?):\*\* \[(.*?)\]/gs, '<div class="checkbox-item error"><span class="checkbox-icon">❌</span><strong>$1:</strong> $2</div>')
            .replace(/- \[✅\] \*\*(.*?):\*\* \[(.*?)\]/gs, '<div class="checkbox-item success"><span class="checkbox-icon">✅</span><strong>$1:</strong> $2</div>')
            .replace(/- \[❌\] \*\*(.*?):\*\* (.*?)(?=\n- |\n## |\n### |$)/gs, '<div class="checkbox-item error"><span class="checkbox-icon">❌</span><strong>$1:</strong> $2</div>')
            .replace(/- \[✅\] \*\*(.*?):\*\* (.*?)(?=\n- |\n## |\n### |$)/gs, '<div class="checkbox-item success"><span class="checkbox-icon">✅</span><strong>$1:</strong> $2</div>')
            .replace(/- \[❌\]/g, '<div class="checkbox-item error"><span class="checkbox-icon">❌</span>')
            .replace(/- \[✅\]/g, '<div class="checkbox-item success"><span class="checkbox-icon">✅</span>')
            .replace(/- \[\]/g, '<div class="checkbox-item"><span class="checkbox-icon">⬜</span>')
            
            // Texto en negrita con estilo
            .replace(/\*\*(.*?)\*\*/g, '<strong class="text-bold">$1</strong>')
            
            // Timeline items
            .replace(/- 🟢 \*\*(.*?):\*\*(.*)/g, '<div class="timeline-item success"><span class="timeline-dot">🟢</span><strong>$1:</strong>$2</div>')
            .replace(/- 🔴 \*\*(.*?):\*\*(.*)/g, '<div class="timeline-item error"><span class="timeline-dot">🔴</span><strong>$1:</strong>$2</div>')
            .replace(/- 🟡 \*\*(.*?):\*\*(.*)/g, '<div class="timeline-item warning"><span class="timeline-dot">🟡</span><strong>$1:</strong>$2</div>')
            .replace(/- 🔵 \*\*(.*?):\*\*(.*)/g, '<div class="timeline-item info"><span class="timeline-dot">🔵</span><strong>$1:</strong>$2</div>')
            .replace(/- ⚫ \*\*(.*?):\*\*(.*)/g, '<div class="timeline-item neutral"><span class="timeline-dot">⚫</span><strong>$1:</strong>$2</div>')
            
            // Estrellas de rating
            .replace(/\[(\d)\]⭐/g, '<span class="rating-stars">$1⭐</span>')
            
            // Badges de estado
            .replace(/\[CRÍTICO\]/g, '<span class="badge badge-critical">CRÍTICO</span>')
            .replace(/\[ALTO\]/g, '<span class="badge badge-high">ALTO</span>')
            .replace(/\[BAJO\]/g, '<span class="badge badge-low">BAJO</span>')
            .replace(/\[NO\]/g, '<span class="badge badge-no">NO</span>')
            .replace(/\[SÍ\]/g, '<span class="badge badge-yes">SÍ</span>')
            
            // Números destacados (fechas, duraciones, etc.)
            .replace(/(\d{1,2}\/\d{1,2}\/\d{2,4})/g, '<span class="highlight-number">$1</span>')
            .replace(/(\d{1,2}:\d{2})/g, '<span class="highlight-number">$1</span>')
            .replace(/(\d+\s+min)/g, '<span class="highlight-number">$1</span>')
            .replace(/(\d+\s+segundo[s]?)/g, '<span class="highlight-number">$1</span>')
            
            // Separadores de sección
            .replace(/^---$/gim, '<hr>')
            
            // Info rows como "Cliente: Yoshida"
            .replace(/^\*\*([^*]+):\*\* (.+)$/gim, '<div class="info-row"><span class="info-label">$1:</span><span class="info-value">$2</span></div>')
            
            // Párrafos normales
            .replace(/\n\n/g, '</p><p class="analisis-p">')
            
            // Envolver todo el contenido
            .replace(/^/, '<div class="ia-response"><p class="analisis-p">')
            .replace(/$/, '</p></div>');
        
        // Limpiar párrafos vacíos y mal formados
        html = html
            .replace(/<p class="analisis-p"><\/p>/g, '')
            .replace(/<p class="analisis-p">(<h[1-4])/g, '$1')
            .replace(/(<\/h[1-4]>)<\/p>/g, '$1')
            .replace(/<p class="analisis-p">(<div)/g, '$1')
            .replace(/(<\/div>)<\/p>/g, '$1');
        
        console.log('✅ Conversión de Markdown completada con formato profesional IA');
        return html;
    }

    /**
     * Expande el popup a tamaño máximo y muestra contenido - EXPANSIÓN REAL DEL POPUP
     * @param {string} htmlContent - Contenido HTML a mostrar
     */
    function abrirModalInterno(htmlContent) {
        console.log('Expandiendo popup a tamaño máximo...');
        
        // Verificar que el HTML se preserve íntegramente
        if (!htmlContent || typeof htmlContent !== 'string') {
            console.error('❌ Contenido HTML inválido:', htmlContent);
            mostrarNotificacion('❌ Error: contenido HTML no válido', 'error');
            return;
        }
        
        // Guardar el HTML actual para los botones
        currentSummaryHTML = htmlContent;
        
        // Activar modo modal
        document.body.classList.add('modal-active');
        
        // FORZAR dimensiones específicamente para extensiones Chrome
        setTimeout(() => {
            document.body.style.cssText = `
                width: 800px !important;
                height: 600px !important;
                min-width: 800px !important;
                min-height: 600px !important;
                max-width: 800px !important;
                max-height: 600px !important;
                margin: 0 !important;
                padding: 0 !important;
                overflow: hidden !important;
            `;
            
            console.log('Dimensiones forzadas a 800x600px');
        }, 50);
        
        // Mostrar contenido en el modal interno
        const modalOverlay = document.getElementById('modalOverlay');
        const summaryContent = document.getElementById('summaryContent');
        
        if (modalOverlay && summaryContent) {
            console.log('Estableciendo contenido HTML en modal...');
            
            // Limpiar contenido previo
            summaryContent.innerHTML = '';
            
            // Establecer el contenido HTML en el modal
            console.log('DEBUG - HTML A INSERTAR:', htmlContent);
            summaryContent.innerHTML = htmlContent;
            console.log('Contenido establecido. Length:', summaryContent.innerHTML.length);
            console.log('DEBUG - HTML INSERTADO:', summaryContent.innerHTML);
            
            modalOverlay.style.display = 'flex';
            
            // Forzar reflow
            modalOverlay.offsetHeight;
            
            // Agregar clase show para hacerlo visible
            setTimeout(() => {
                modalOverlay.classList.add('show');
                console.log('Modal interno mostrado');
            }, 10);
            
            // Ocultar el menú principal
            const compactView = document.getElementById('compactView');
            if (compactView) {
                compactView.style.display = 'none';
            }
            
            console.log('✅ Modal interno expandido a 800x600px');
            mostrarNotificacion('✅ Contenido mostrado en popup expandido', 'success');
        } else {
            console.error('❌ No se encontraron elementos del modal');
            mostrarNotificacion('❌ Error al mostrar modal', 'error');
        }
    }
    
    /**
     * Envía webhook desde el modal (crear nota o crear tarea)
     * @param {string} accion - Acción a realizar (crear_nota o crear_tarea)
     */
    function enviarWebhookModal(accion) {
        console.log('=== ENVIANDO WEBHOOK DESDE MODAL ===', accion);
        
        // Verificar que esté configurado el webhook
        if (!webhookUrl) {
            mostrarNotificacion('❌ Configura primero la URL del webhook', 'error');
            return;
        }
        
        // Mostrar loader
        mostrarLoader(`${accion === 'crear_nota' ? 'Creando nota' : 'Creando tarea'}...`);
        
        // Obtener el contenido HTML actual del modal
        const summaryContent = document.getElementById('summaryContent');
        const content = summaryContent ? summaryContent.innerHTML : currentSummaryHTML;
        
        // Obtener URL de la pestaña actual
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            if (tabs && tabs[0]) {
                const currentUrl = tabs[0].url;
                
                // Preparar datos para el webhook
                const datos = {
                    accion: accion,
                    header: accion === 'crear_nota' ? 'Crear Nota' : 'Crear Tarea',
                    payload: content,
                    url_completa: currentUrl,
                    timestamp: new Date().toISOString(),
                    formato: 'HTML'
                };
                
                console.log('🔍 Datos a enviar:', JSON.stringify(datos, null, 2));
                
                // Enviar al background script
                chrome.runtime.sendMessage({
                    tipo: 'webhook',
                    url: webhookUrl,
                    datos: datos
                }, function(response) {
                    console.log('Respuesta del envío de información:', response);
                    ocultarLoader();
                    
                    if (response && response.success) {
                        mostrarNotificacion(`✅ ${accion === 'crear_nota' ? 'Nota' : 'Tarea'} creada correctamente`, 'success');
                    } else {
                        console.error('Error en respuesta:', response);
                        mostrarNotificacion(`❌ Error al ${accion === 'crear_nota' ? 'crear nota' : 'crear tarea'}`, 'error');
                    }
                });
            }
        });
    }
    
    /**
     * Copia el contenido del modal al portapapeles
     */
    function copiarContenidoModal() {
        console.log('=== COPIANDO DESDE MODAL ===');
        
        try {
            const summaryContent = document.getElementById('summaryContent');
            const content = summaryContent ? summaryContent.innerHTML : currentSummaryHTML;
            
            // Obtener URL actual
            chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
                const currentUrl = tabs && tabs[0] ? tabs[0].url : 'unknown';
                const contenidoCompleto = content + '\\n\\n<!-- URL: ' + currentUrl + ' -->';
                
                // Crear elemento temporal para copiar
                const textArea = document.createElement('textarea');
                textArea.value = contenidoCompleto;
                textArea.style.position = 'fixed';
                textArea.style.left = '-9999px';
                document.body.appendChild(textArea);
                textArea.select();
                
                try {
                    const successful = document.execCommand('copy');
                    document.body.removeChild(textArea);
                    
                    if (successful) {
                        mostrarNotificacion('✅ Contenido copiado al portapapeles', 'success');
                    } else {
                        mostrarNotificacion('❌ Error al copiar contenido', 'error');
                    }
                } catch (err) {
                    document.body.removeChild(textArea);
                    console.error('Error al copiar:', err);
                    mostrarNotificacion('❌ Error al copiar contenido', 'error');
                }
            });
        } catch (err) {
            console.error('Error al procesar copia:', err);
            mostrarNotificacion('❌ Error al copiar contenido', 'error');
        }
    }
    
    /**
     * Envía el contenido del modal por email
     */
    function enviarPorEmailModal() {
        console.log('=== ENVIANDO EMAIL DESDE MODAL ===');
        
        try {
            const summaryContent = document.getElementById('summaryContent');
            const content = summaryContent ? summaryContent.innerHTML : currentSummaryHTML;
            
            // Obtener URL actual
            chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
                const currentUrl = tabs && tabs[0] ? tabs[0].url : 'unknown';
                
                const subject = encodeURIComponent('Resumen APP CLOUDE CRM');
                const body = encodeURIComponent(content + '\\n\\n<!-- Fuente: ' + currentUrl + ' -->');
                const mailtoLink = `mailto:?subject=${subject}&body=${body}`;
                
                window.open(mailtoLink);
                mostrarNotificacion('✅ Abriendo cliente de email...', 'success');
            });
        } catch (err) {
            console.error('Error al enviar email:', err);
            mostrarNotificacion('❌ Error al abrir cliente de email', 'error');
        }
    }

    
    // ===== FUNCIONES DE HISTORIAL =====
    
    /**
     * Muestra u oculta el historial desplegable
     */
    function toggleHistorial() {
        if (historyList) {
            if (historyList.style.display === "none" || historyList.style.display === "") {
                mostrarHistorial();
                historyList.style.display = "block";
            } else {
                historyList.style.display = "none";
            }
        }
    }
    
    /**
     * Muestra las últimas 10 consultas en el historial
     */
    function mostrarHistorial() {
        if (!historyListContent) return;
        
        historyListContent.innerHTML = "";
        
        if (historialConsultas.length === 0) {
            historyListContent.innerHTML = "<div class=\"empty-history\">No hay consultas recientes</div>";
            return;
        }
        
        // Mostrar las últimas 10 consultas
        const ultimasConsultas = historialConsultas.slice(0, 10);
        
        ultimasConsultas.forEach(consulta => {
            const item = document.createElement("div");
            item.className = "history-item";
            
            const fecha = new Date(consulta.fecha);
            const fechaFormato = `${fecha.toLocaleDateString()} ${fecha.toLocaleTimeString()}`;
            
            item.innerHTML = `
                <div class="history-item-header">
                    <span class="history-action">${consulta.accion}</span>
                    <span class="history-date">${fechaFormato}</span>
                </div>
                <div class="history-url">${consulta.url}</div>
            `;
            
            // Click para abrir el resumen guardado
            item.addEventListener("click", function() {
                console.log("🔍 HISTORIAL: Abriendo resumen desde historial...");
                console.log("🔍 HISTORIAL: HTML length:", consulta.html ? consulta.html.length : 'null');
                console.log("🔍 HISTORIAL: HTML content preview:", consulta.html ? consulta.html.substring(0, 200) + '...' : 'no content');
                
                // Establecer el HTML actual para que los botones funcionen
                currentSummaryHTML = consulta.html;
                
                // Verificar elementos antes de abrir modal
                const modalOverlay = document.getElementById('modalOverlay');
                const summaryContent = document.getElementById('summaryContent');
                console.log("🔍 HISTORIAL: Modal elements check:", {
                    modalOverlay: !!modalOverlay,
                    summaryContent: !!summaryContent
                });
                
                abrirModalInterno(consulta.html);
                historyList.style.display = "none";
            });
            
            historyListContent.appendChild(item);
        });
        
        // Actualizar badge
        actualizarBadgeHistorial();
    }
    
    /**
     * Agrega una consulta al historial
     * @param {Object} consulta - Datos de la consulta
     */
    function agregarAlHistorial(consulta) {
        // Agregar al inicio del array
        historialConsultas.unshift(consulta);
        
        // Mantener solo las últimas 10 consultas
        if (historialConsultas.length > 10) {
            historialConsultas = historialConsultas.slice(0, 10);
        }
        
        // Guardar en almacenamiento local
        guardarHistorial();
        
        // Actualizar badge
        actualizarBadgeHistorial();
    }
    
    /**
     * Actualiza el badge del botón de historial
     */
    function actualizarBadgeHistorial() {
        const badge = document.getElementById("historyBadge");
        if (badge && historialConsultas.length > 0) {
            badge.textContent = historialConsultas.length;
            badge.style.display = "inline-block";
        }
    }
    
    /**
     * Guarda el historial en el almacenamiento local
     */
    function guardarHistorial() {
        chrome.storage.local.set({
            "historialConsultas": historialConsultas
        }, function() {
            console.log("Historial guardado");
        });
    }
    
    /**
     * Carga el historial desde el almacenamiento local
     */
    function cargarHistorial() {
        chrome.storage.local.get(["historialConsultas"], function(result) {
            if (result.historialConsultas) {
                historialConsultas = result.historialConsultas;
                console.log("🔍 HISTORIAL: Cargado desde storage:", historialConsultas.length, "items");
                historialConsultas.forEach((item, index) => {
                    console.log(`🔍 HISTORIAL[${index}]:`, {
                        accion: item.accion,
                        htmlLength: item.html ? item.html.length : 'no html',
                        url: item.url
                    });
                });
                actualizarBadgeHistorial();
            } else {
                console.log("🔍 HISTORIAL: No hay historial en storage");
            }
        });
    }
    
    /**
     * Carga la configuración desde el almacenamiento local
     */
    function cargarConfiguracion() {
        chrome.storage.local.get(["webhookUrl"], function(result) {
            if (result.webhookUrl) {
                webhookUrl = result.webhookUrl;
                if (webhookUrlInput) {
                    webhookUrlInput.value = webhookUrl;
                }
                console.log("Configuración cargada");
            }
        });
    }
    
    /**
     * Abre el modal de configuración
     */
    function abrirConfiguracion() {
        if (configOverlay) {
            configOverlay.style.display = "flex";
            setTimeout(() => {
                configOverlay.classList.add("show");
            }, 10);
            
            // Limpiar estado anterior
            if (configStatus) {
                configStatus.textContent = "";
                configStatus.className = "config-status";
            }
        }
    }
    
    /**
     * Muestra una notificación temporal
     * @param {string} mensaje - Mensaje a mostrar
     * @param {string} tipo - Tipo de notificación (info, success, error)
     */
    function mostrarNotificacion(mensaje, tipo = "info") {
        // Remover notificación anterior si existe
        const notificacionAnterior = document.querySelector(".notification");
        if (notificacionAnterior) {
            notificacionAnterior.remove();
        }
        
        // Crear nueva notificación
        const notificacion = document.createElement("div");
        notificacion.className = `notification notification-${tipo}`;
        notificacion.textContent = mensaje;
        
        // Agregar al body
        document.body.appendChild(notificacion);
        
        // Mostrar con animación
        setTimeout(() => {
            notificacion.classList.add("show");
        }, 10);
        
        // Ocultar después de 3 segundos
        setTimeout(() => {
            notificacion.classList.remove("show");
            setTimeout(() => {
                notificacion.remove();
            }, 300);
        }, 3000);
    }
    
    
    console.log("APP CLOUDE CRM listo");
});
