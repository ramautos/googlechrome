// result_window.js - Ventana de resultados con contexto completo

let webhookUrl = '';
let currentSummaryHTML = '';
let historialConsultas = [];

document.addEventListener('DOMContentLoaded', function() {
    console.log('Cargando ventana de resultado...');
    
    // CARGAR TODO EL CONTEXTO desde storage
    chrome.storage.local.get(['modalContent', 'webhookUrl', 'historialConsultas', 'contextData'], function(result) {
        console.log('Datos recuperados:', result);
        
        // Restaurar contenido HTML
        if (result.modalContent) {
            const summaryContent = document.getElementById('summaryContent');
            summaryContent.innerHTML = result.modalContent;
            currentSummaryHTML = result.modalContent;
            console.log('Contenido HTML restaurado');
        }
        
        // Restaurar configuración webhook
        if (result.webhookUrl) {
            webhookUrl = result.webhookUrl;
            console.log('URL webhook restaurada');
        }
        
        // Restaurar historial
        if (result.historialConsultas) {
            historialConsultas = result.historialConsultas;
            console.log('Historial restaurado');
        }
    });
    
    // EVENT LISTENERS - Mantener toda la funcionalidad
    
    // Cerrar ventana
    document.getElementById('closeBtn').addEventListener('click', function() {
        window.close();
    });
    
    // Crear Nota
    document.getElementById('btnCrearNota').addEventListener('click', function() {
        console.log('Creando nota desde ventana separada...');
        enviarWebhookModal('crear_nota');
    });
    
    // Crear Tarea  
    document.getElementById('btnCrearTarea').addEventListener('click', function() {
        console.log('Creando tarea desde ventana separada...');
        enviarWebhookModal('crear_tarea');
    });
    
    // Copiar
    document.getElementById('btnCopiar').addEventListener('click', function() {
        copiarContenidoModal();
    });
    
    // Email
    document.getElementById('btnEnviarEmail').addEventListener('click', function() {
        enviarPorEmailModal();
    });
    
    // FUNCIONES QUE MANTIENEN EL CONTEXTO
    
    function enviarWebhookModal(accion) {
        if (!webhookUrl) {
            mostrarNotificacion('❌ Webhook no configurado', 'error');
            return;
        }
        
        const summaryContent = document.getElementById('summaryContent');
        const content = summaryContent ? summaryContent.innerHTML : currentSummaryHTML;
        
        // Obtener URL de la pestaña original (NO la ventana actual)
        chrome.tabs.query({active: true, currentWindow: false}, function(tabs) {
            const currentUrl = tabs && tabs[0] ? tabs[0].url : 'unknown';
            
            const datos = {
                accion: accion,
                header: accion === 'crear_nota' ? 'Crear Nota' : 'Crear Tarea',
                payload: content,
                url_completa: currentUrl,
                timestamp: new Date().toISOString(),
                formato: 'HTML',
                from: 'secondary_window'  // IDENTIFICAR que viene de ventana secundaria
            };
            
            // Enviar a background script CON CONTEXTO
            chrome.runtime.sendMessage({
                tipo: 'webhook',
                url: webhookUrl,
                datos: datos,
                from: 'secondary_window'  // IMPORTANTE: Identificar origen
            }, function(response) {
                if (response && response.success) {
                    mostrarNotificacion(`✅ ${accion === 'crear_nota' ? 'Nota' : 'Tarea'} creada`, 'success');
                } else {
                    mostrarNotificacion(`❌ Error al ${accion === 'crear_nota' ? 'crear nota' : 'crear tarea'}`, 'error');
                }
            });
        });
    }
    
    function copiarContenidoModal() {
        const summaryContent = document.getElementById('summaryContent');
        const content = summaryContent ? summaryContent.innerHTML : currentSummaryHTML;
        
        // Obtener URL actual
        chrome.tabs.query({active: true, currentWindow: false}, function(tabs) {
            const currentUrl = tabs && tabs[0] ? tabs[0].url : 'unknown';
            const contenidoCompleto = content + '\n\n<!-- URL: ' + currentUrl + ' -->';
            
            // Usar la nueva API de Clipboard si está disponible
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(contenidoCompleto).then(function() {
                    mostrarNotificacion('✅ Contenido copiado', 'success');
                }).catch(function(err) {
                    console.error('Error al copiar:', err);
                    copiarConFallback(contenidoCompleto);
                });
            } else {
                copiarConFallback(contenidoCompleto);
            }
        });
    }
    
    function copiarConFallback(contenido) {
        // Fallback para navegadores que no soportan la nueva API
        try {
            const textArea = document.createElement('textarea');
            textArea.value = contenido;
            textArea.style.position = 'fixed';
            textArea.style.left = '-9999px';
            document.body.appendChild(textArea);
            textArea.select();
            
            const successful = document.execCommand('copy');
            document.body.removeChild(textArea);
            
            if (successful) {
                mostrarNotificacion('✅ Contenido copiado', 'success');
            } else {
                mostrarNotificacion('❌ Error al copiar', 'error');
            }
        } catch (err) {
            console.error('Error al copiar:', err);
            mostrarNotificacion('❌ Error al copiar', 'error');
        }
    }
    
    function enviarPorEmailModal() {
        const summaryContent = document.getElementById('summaryContent');
        const content = summaryContent ? summaryContent.innerHTML : currentSummaryHTML;
        
        // Obtener URL actual
        chrome.tabs.query({active: true, currentWindow: false}, function(tabs) {
            const currentUrl = tabs && tabs[0] ? tabs[0].url : 'unknown';
            
            const subject = encodeURIComponent('Resumen APP CLOUDE CRM');
            const body = encodeURIComponent(content + '\n\n<!-- Fuente: ' + currentUrl + ' -->');
            const mailtoLink = `mailto:?subject=${subject}&body=${body}`;
            
            window.open(mailtoLink);
            mostrarNotificacion('✅ Abriendo cliente de email...', 'success');
        });
    }
    
    function mostrarNotificacion(mensaje, tipo) {
        // Remover notificación anterior si existe
        const notificacionAnterior = document.querySelector('.notification');
        if (notificacionAnterior) {
            notificacionAnterior.remove();
        }
        
        const notificacion = document.createElement('div');
        notificacion.className = `notification notification-${tipo} show`;
        notificacion.textContent = mensaje;
        document.body.appendChild(notificacion);
        
        setTimeout(() => {
            notificacion.classList.remove('show');
            setTimeout(() => {
                notificacion.remove();
            }, 300);
        }, 3000);
    }
});