// popup.js - Controlador principal de la extensión Cloud CRM
console.log('🔍 POPUP.JS CARGADO - INICIO');

// Variable para almacenar el contenido HTML actual del resumen
let currentSummaryHTML = '';
let historialConsultas = [];
let webhookUrl = '';
let loaderInterval = null;
let loaderSeconds = 0;

console.log('🔍 VARIABLES GLOBALES DEFINIDAS');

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
     * Muestra el loader con contador de segundos
     * @param {string} mensaje - Mensaje a mostrar en el loader
     */
    function mostrarLoader(mensaje) {
        // Crear overlay de loader si no existe
        let loader = document.getElementById('loaderOverlay');
        if (!loader) {
            loader = document.createElement('div');
            loader.id = 'loaderOverlay';
            loader.className = 'loader-overlay';
            loader.innerHTML = `
                <div class="loader-content">
                    <div class="spinner"></div>
                    <div class="loader-text" id="loaderText">Procesando...</div>
                    <div class="loader-counter" id="loaderCounter">0 segundos</div>
                </div>
            `;
            document.body.appendChild(loader);
        }
        
        const loaderText = document.getElementById('loaderText');
        const loaderCounter = document.getElementById('loaderCounter');
        
        loaderText.textContent = mensaje;
        loaderSeconds = 0;
        loaderCounter.textContent = '0 segundos';
        loader.style.display = 'flex';
        
        // Deshabilitar botones principales
        document.querySelectorAll('.main-btn, .history-btn, .secondary-btn').forEach(btn => {
            btn.disabled = true;
            btn.style.opacity = '0.6';
        });
        
        // Iniciar contador
        loaderInterval = setInterval(() => {
            loaderSeconds++;
            loaderCounter.textContent = loaderSeconds + ' segundo' + (loaderSeconds === 1 ? '' : 's');
        }, 1000);
    }
    
    /**
     * Oculta el loader y habilita botones
     */
    function ocultarLoader() {
        const loader = document.getElementById('loaderOverlay');
        if (loader) {
            loader.style.display = 'none';
        }
        
        // Habilitar botones principales
        document.querySelectorAll('.main-btn, .history-btn, .secondary-btn').forEach(btn => {
            btn.disabled = false;
            btn.style.opacity = '1';
        });
        
        // Detener contador
        if (loaderInterval) {
            clearInterval(loaderInterval);
            loaderInterval = null;
        }
    }
    
    // ===== FUNCIONES PRINCIPALES =====
    
    /**
     * Envía solicitud al webhook con la acción especificada
     * @param {string} accion - Tipo de acción (resumir o crear speech de venta)
     */
    function enviarWebhook(accion) {
        // Verificar que esté configurado el webhook
        if (!webhookUrl) {
            mostrarNotificacion('❌ Configura primero la URL del webhook', 'error');
            abrirConfiguracion();
            return;
        }
        
        // Obtener URL de la pestaña actual
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            if (tabs && tabs[0]) {
                const currentUrl = tabs[0].url;
                
                // Preparar datos según especificaciones: solo la palabra + URL completa
                let datos;
                if (accion === 'resumir') {
                    // Para resumir: enviar ÚNICAMENTE "resumir" + URL completa
                    datos = `resumir ${currentUrl}`;
                } else {
                    // Para otras acciones: enviar la acción + URL completa
                    datos = {
                        accion: accion,
                        url_completa: currentUrl,
                        timestamp: new Date().toISOString()
                    };
                }
                
                // Mostrar loader con contador
                mostrarLoader(`Procesando: ${accion}...`);
                
                // Enviar al background script para hacer la petición
                chrome.runtime.sendMessage({
                    tipo: 'webhook',
                    url: webhookUrl,
                    datos: datos
                }, function(response) {
                    console.log('Respuesta recibida:', response);
                    ocultarLoader(); // Ocultar loader al recibir respuesta
                    
                    if (response && response.success) {
                        console.log('Procesando información exitosamente...');
                        // Procesar respuesta HTML del webhook
                        procesarRespuestaWebhook(response.data, accion, currentUrl);
                    } else {
                        console.error('Error en respuesta:', response);
                        mostrarNotificacion('❌ Error al procesar solicitud', 'error');
                    }
                });
            }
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
        
        // Validación estricta: ÚNICAMENTE formato HTML válido (según especificaciones)
        if (!htmlContent || typeof htmlContent !== 'string') {
            console.error('Contenido inválido:', htmlContent);
            mostrarNotificacion('❌ Formato de webhook inválido - se requiere HTML', 'error');
            return;
        }
        
        // Verificar que el contenido contenga elementos HTML (no solo texto plano)
        const hasHtmlTags = /<[a-z][\s\S]*>/i.test(htmlContent);
        if (!hasHtmlTags) {
            console.error('No contiene tags HTML:', htmlContent.substring(0, 200));
            mostrarNotificacion('❌ Formato requerido: HTML únicamente - NO texto plano', 'error');
            return;
        }
        
        console.log('HTML válido detectado, preservando contenido...');
        // Preservar TODO el contenido HTML íntegramente (según especificaciones)
        currentSummaryHTML = htmlContent;
        
        // Agregar al historial
        const consulta = {
            id: Date.now(),
            accion: accion,
            url: url,
            fecha: new Date().toISOString(),
            html: htmlContent
        };
        
        agregarAlHistorial(consulta);
        
        // Mostrar el contenido en el modal interno
        abrirModalInterno(htmlContent);
        
        mostrarNotificacion('✅ Información procesada correctamente', 'success');
    }
    
    /**
     * Abre el modal interno con el HTML proporcionado - MODAL INTERNO SIN NUEVA VENTANA
     * @param {string} htmlContent - Contenido HTML a mostrar
     */
    function abrirModalInterno(htmlContent) {
        console.log('🔍 === INICIANDO abrirModalInterno ===');
        console.log('🔍 HTML length:', htmlContent ? htmlContent.length : 'null');
        console.log('🔍 HTML type:', typeof htmlContent);
        console.log('🔍 HTML preview:', htmlContent ? htmlContent.substring(0, 300) + '...' : 'no content');
        
        // Verificar que el HTML se preserve íntegramente
        if (!htmlContent || typeof htmlContent !== 'string') {
            console.error('🔍 ❌ Contenido HTML inválido:', htmlContent);
            mostrarNotificacion('❌ Error: contenido HTML no válido', 'error');
            return;
        }
        
        // Guardar el HTML actual para los botones
        currentSummaryHTML = htmlContent;
        console.log('🔍 currentSummaryHTML actualizado');
        
        // Obtener el modal overlay
        const modalOverlay = document.getElementById('modalOverlay');
        const summaryContent = document.getElementById('summaryContent');
        
        console.log('🔍 Elementos encontrados:', {
            modalOverlay: !!modalOverlay,
            summaryContent: !!summaryContent,
            modalDisplay: modalOverlay ? modalOverlay.style.display : 'no modal',
            summaryCurrentContent: summaryContent ? summaryContent.innerHTML.length : 'no summary'
        });
        
        if (modalOverlay && summaryContent) {
            console.log('🔍 Estableciendo contenido HTML en modal...');
            
            // Limpiar contenido previo
            summaryContent.innerHTML = '';
            
            // Establecer el contenido HTML en el modal
            summaryContent.innerHTML = htmlContent;
            console.log('🔍 Contenido establecido. New length:', summaryContent.innerHTML.length);
            console.log('🔍 HTML preview after setting:', summaryContent.innerHTML.substring(0, 200) + '...');
            
            // Mostrar el modal
            console.log('🔍 Mostrando modal...');
            
            // Activar modo modal para expandir popup
            document.body.classList.add('modal-active');
            
            console.log('🔍 Modal activado - Verificando dimensiones:');
            setTimeout(() => {
                console.log('🔍 Body classes:', document.body.className);
                console.log('🔍 Body computed width:', window.getComputedStyle(document.body).width);
                console.log('🔍 Body computed height:', window.getComputedStyle(document.body).height);
                console.log('🔍 Body offset width:', document.body.offsetWidth);
                console.log('🔍 Body offset height:', document.body.offsetHeight);
                
                const modalContainer = modalOverlay.querySelector('.modal-container');
                if (modalContainer) {
                    console.log('🔍 Modal container width:', modalContainer.offsetWidth);
                    console.log('🔍 Modal container height:', modalContainer.offsetHeight);
                    console.log('🔍 Modal container computed height:', window.getComputedStyle(modalContainer).height);
                }
                
                // Forzar dimensiones si no son correctas
                if (document.body.offsetHeight < 780) {
                    console.log('⚠️ FORZANDO DIMENSIONES 800x780px');
                    document.body.style.width = '800px !important';
                    document.body.style.height = '780px !important';
                    document.body.style.minWidth = '800px !important';
                    document.body.style.minHeight = '780px !important';
                    document.body.style.maxWidth = '800px !important';
                    document.body.style.maxHeight = '780px !important';
                }
            }, 50);
            
            modalOverlay.style.display = 'flex';
            
            // Forzar reflow para asegurar renderizado
            modalOverlay.offsetHeight;
            
            // Agregar clase show para hacerlo visible (según CSS)
            setTimeout(() => {
                modalOverlay.classList.add('show');
                console.log('🔍 Clase show agregada al modal');
                console.log('🔍 Body modal-active clase agregada');
                // Verificar contenido final
                console.log('🔍 Contenido final visible:', summaryContent.innerHTML.length > 0);
            }, 10);
            
            console.log('🔍 Modal display set to:', modalOverlay.style.display);
            
            // Ocultar el menú principal
            const compactView = document.getElementById('compactView');
            if (compactView) {
                console.log('🔍 Ocultando compact view...');
                compactView.style.display = 'none';
                console.log('🔍 Compact view display set to:', compactView.style.display);
            } else {
                console.log('🔍 ⚠️ Compact view no encontrado');
            }
            
            console.log('🔍 ✅ Modal interno mostrado exitosamente');
            mostrarNotificacion('✅ Contenido cargado en modal', 'success');
        } else {
            console.error('🔍 ❌ No se encontraron elementos del modal:', {
                modalOverlay: !!modalOverlay,
                summaryContent: !!summaryContent
            });
            mostrarNotificacion('❌ Error al mostrar modal', 'error');
        }
        
        console.log('🔍 === FIN abrirModalInterno ===');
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
