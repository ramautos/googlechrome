// result_window.js - Script para la ventana de resultados del webhook

console.log('🔍 === VENTANA DE RESULTADOS INICIADA ===');

// Variables globales
let loaderInterval;
let loaderSeconds = 0;
let currentHTML = '';

// Función para mostrar loader
function mostrarLoader(mensaje) {
    const loader = document.getElementById('loader');
    const loaderText = document.getElementById('loaderText');
    const loaderCounter = document.getElementById('loaderCounter');
    
    loaderText.textContent = mensaje;
    loaderSeconds = 0;
    loaderCounter.textContent = '0 segundos';
    loader.style.display = 'flex';
    
    // Deshabilitar todos los botones
    document.querySelectorAll('.action-btn').forEach(btn => btn.disabled = true);
    
    // Iniciar contador
    loaderInterval = setInterval(() => {
        loaderSeconds++;
        loaderCounter.textContent = loaderSeconds + ' segundo' + (loaderSeconds === 1 ? '' : 's');
    }, 1000);
}

// Función para ocultar loader
function ocultarLoader() {
    const loader = document.getElementById('loader');
    loader.style.display = 'none';
    
    // Habilitar todos los botones
    document.querySelectorAll('.action-btn').forEach(btn => btn.disabled = false);
    
    // Detener contador
    if (loaderInterval) {
        clearInterval(loaderInterval);
        loaderInterval = null;
    }
}

// Función para enviar webhook crear nota
function enviarCrearNota() {
    console.log('🔍 === DEBUGGING CREAR NOTA ===');
    mostrarLoader('Creando nota...');
    
    // Verificar si tenemos acceso a las APIs de Chrome
    console.log('chrome.storage disponible:', !!chrome.storage);
    console.log('chrome.runtime disponible:', !!chrome.runtime);
    console.log('chrome.tabs disponible:', !!chrome.tabs);
    
    if (!chrome.storage || !chrome.runtime) {
        ocultarLoader();
        alert('❌ ERROR: Esta ventana no tiene acceso a las APIs de Chrome Extension.\n\nEsto puede suceder por limitaciones del navegador.');
        return;
    }
    
    // Primero verificar si tenemos configuración del webhook
    chrome.storage.local.get(['webhookUrl'], function(result) {
        console.log('🔍 Configuración de storage obtenida:', result);
        
        if (chrome.runtime.lastError) {
            console.error('🔍 Error accediendo a storage:', chrome.runtime.lastError);
            ocultarLoader();
            alert('❌ Error accediendo a la configuración: ' + chrome.runtime.lastError.message);
            return;
        }
        
        if (!result.webhookUrl || result.webhookUrl === 'https://tu-webhook-url.com/api') {
            ocultarLoader();
            alert('❌ ERROR: URL del webhook no configurada.\n\nDebes configurar la URL del webhook en el popup principal antes de usar esta función.');
            return;
        }
        
        const content = document.getElementById('webhookContent').innerHTML;
        console.log('🔍 Contenido a enviar (primeros 100 chars):', content.substring(0, 100));
        
        // Obtener URL de la pestaña activa
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            if (chrome.runtime.lastError) {
                console.error('🔍 Error accediendo a tabs:', chrome.runtime.lastError);
                // Usar URL por defecto si no podemos acceder a tabs
                console.log('🔍 Usando URL por defecto');
                procesarWebhook('crear_nota', content, 'unknown');
                return;
            }
            
            console.log('🔍 Tabs obtenidas:', tabs);
            const currentUrl = tabs && tabs[0] ? tabs[0].url : 'unknown';
            console.log('🔍 URL actual:', currentUrl);
            
            procesarWebhook('crear_nota', content, currentUrl);
        });
    });
}

// Función para enviar webhook crear tarea
function enviarCrearTarea() {
    console.log('🔍 === DEBUGGING CREAR TAREA ===');
    mostrarLoader('Creando tarea...');
    
    // Verificar si tenemos acceso a las APIs de Chrome
    console.log('chrome.storage disponible:', !!chrome.storage);
    console.log('chrome.runtime disponible:', !!chrome.runtime);
    console.log('chrome.tabs disponible:', !!chrome.tabs);
    
    if (!chrome.storage || !chrome.runtime) {
        ocultarLoader();
        alert('❌ ERROR: Esta ventana no tiene acceso a las APIs de Chrome Extension.\n\nEsto puede suceder por limitaciones del navegador.');
        return;
    }
    
    // Primero verificar si tenemos configuración del webhook
    chrome.storage.local.get(['webhookUrl'], function(result) {
        console.log('🔍 Configuración de storage obtenida:', result);
        
        if (chrome.runtime.lastError) {
            console.error('🔍 Error accediendo a storage:', chrome.runtime.lastError);
            ocultarLoader();
            alert('❌ Error accediendo a la configuración: ' + chrome.runtime.lastError.message);
            return;
        }
        
        if (!result.webhookUrl || result.webhookUrl === 'https://tu-webhook-url.com/api') {
            ocultarLoader();
            alert('❌ ERROR: URL del webhook no configurada.\n\nDebes configurar la URL del webhook en el popup principal antes de usar esta función.');
            return;
        }
        
        const content = document.getElementById('webhookContent').innerHTML;
        console.log('🔍 Contenido a enviar (primeros 100 chars):', content.substring(0, 100));
        
        // Obtener URL de la pestaña activa
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            if (chrome.runtime.lastError) {
                console.error('🔍 Error accediendo a tabs:', chrome.runtime.lastError);
                // Usar URL por defecto si no podemos acceder a tabs
                console.log('🔍 Usando URL por defecto');
                procesarWebhook('crear_tarea', content, 'unknown');
                return;
            }
            
            console.log('🔍 Tabs obtenidas:', tabs);
            const currentUrl = tabs && tabs[0] ? tabs[0].url : 'unknown';
            console.log('🔍 URL actual:', currentUrl);
            
            procesarWebhook('crear_tarea', content, currentUrl);
        });
    });
}

// Función centralizada para procesar webhooks
function procesarWebhook(accion, content, currentUrl) {
    const datos = {
        accion: accion,
        header: accion === 'crear_nota' ? 'Crear Nota' : 'Crear Tarea',
        payload: content,
        url_completa: currentUrl,
        timestamp: new Date().toISOString(),
        formato: 'HTML'
    };
    
    console.log('🔍 Datos completos a enviar:', JSON.stringify(datos, null, 2));
    console.log('🔍 Enviando mensaje al background...');
    
    // Enviar directamente al background script
    chrome.runtime.sendMessage({
        tipo: 'webhook',
        datos: datos,
        from: 'secondary_window'
    }, function(response) {
        console.log('🔍 Respuesta del background recibida:', response);
        ocultarLoader();
        
        if (chrome.runtime.lastError) {
            console.error('🔍 Error de runtime:', chrome.runtime.lastError);
            alert('❌ Error de comunicación: ' + chrome.runtime.lastError.message);
            return;
        }
        
        if (response && response.success) {
            alert('✅ ' + (accion === 'crear_nota' ? 'Nota' : 'Tarea') + ' creada correctamente');
            console.log('🔍 === PROCESO COMPLETADO EXITOSAMENTE ===');
        } else {
            console.error('🔍 Error en respuesta:', response);
            alert('❌ Error al ' + (accion === 'crear_nota' ? 'crear nota' : 'crear tarea') + ': ' + (response?.error || 'Error desconocido'));
        }
    });
}

// Función para copiar al portapapeles
function copyToClipboard() {
    console.log('🔍 === COPIANDO CONTENIDO ===');
    mostrarLoader('Copiando contenido...');
    
    try {
        const content = document.getElementById('webhookContent').innerHTML;
        
        // Obtener URL de la pestaña activa o usar URL por defecto
        if (chrome.tabs) {
            chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
                const currentUrl = tabs && tabs[0] ? tabs[0].url : 'unknown';
                ejecutarCopia(content, currentUrl);
            });
        } else {
            ejecutarCopia(content, 'unknown');
        }
    } catch (err) {
        ocultarLoader();
        console.error('🔍 Error al acceder a contenido:', err);
        alert('❌ Error al obtener contenido para copiar');
    }
}

function ejecutarCopia(content, currentUrl) {
    try {
        const contenidoCompleto = content + '\n\n<!-- URL: ' + currentUrl + ' -->';
        
        // Fallback más compatible: crear un elemento de texto temporal
        const textArea = document.createElement('textarea');
        textArea.value = contenidoCompleto;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        textArea.style.top = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        setTimeout(() => {
            try {
                const successful = document.execCommand('copy');
                document.body.removeChild(textArea);
                ocultarLoader();
                
                if (successful) {
                    alert('✅ Contenido copiado al portapapeles');
                } else {
                    // Intentar con API moderno como fallback
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(contenidoCompleto).then(() => {
                            alert('✅ Contenido copiado al portapapeles');
                        }).catch(err => {
                            console.error('Error clipboard API:', err);
                            alert('❌ Error al copiar contenido');
                        });
                    } else {
                        alert('❌ Error al copiar contenido');
                    }
                }
            } catch (err) {
                document.body.removeChild(textArea);
                ocultarLoader();
                console.error('Error en execCommand:', err);
                alert('❌ Error al copiar contenido: ' + err.message);
            }
        }, 100);
        
    } catch (err) {
        ocultarLoader();
        console.error('🔍 Error al procesar copia:', err);
        alert('❌ Error al copiar contenido: ' + err.message);
    }
}

// Función para enviar por email
function sendEmail() {
    console.log('🔍 === ENVIANDO EMAIL ===');
    
    const content = document.getElementById('webhookContent').innerHTML;
    
    // Obtener URL de la pestaña activa o usar URL por defecto
    if (chrome.tabs) {
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            const currentUrl = tabs && tabs[0] ? tabs[0].url : 'unknown';
            ejecutarEmail(content, currentUrl);
        });
    } else {
        ejecutarEmail(content, 'unknown');
    }
}

function ejecutarEmail(content, currentUrl) {
    const subject = encodeURIComponent('Resumen APP CLOUDE CRM');
    const body = encodeURIComponent(content + '\n\n<!-- Fuente: ' + currentUrl + ' -->');
    const mailtoLink = `mailto:?subject=${subject}&body=${body}`;
    
    try {
        window.location.href = mailtoLink;
        alert('✅ Abriendo cliente de email...');
    } catch (err) {
        console.error('Error al abrir email:', err);
        alert('❌ Error al abrir cliente de email');
    }
}

// Función para cargar contenido HTML desde URL params o storage
function cargarContenido() {
    console.log('🔍 === CARGANDO CONTENIDO ===');
    
    // Intentar obtener el contenido desde el hash de la URL
    const hashContent = window.location.hash.substring(1);
    if (hashContent) {
        try {
            const decodedContent = decodeURIComponent(hashContent);
            document.getElementById('webhookContent').innerHTML = decodedContent;
            currentHTML = decodedContent;
            console.log('🔍 Contenido cargado desde URL hash:', decodedContent.length, 'caracteres');
            return;
        } catch (err) {
            console.error('🔍 Error decodificando hash:', err);
        }
    }
    
    // Fallback: mostrar mensaje de carga
    document.getElementById('webhookContent').innerHTML = '<p>Cargando contenido...</p>';
}

// Inicializar cuando el DOM está listo
document.addEventListener('DOMContentLoaded', function() {
    console.log('🔍 DOM cargado, inicializando ventana de resultados...');
    cargarContenido();
});

console.log('🔍 === SCRIPT DE VENTANA DE RESULTADOS CARGADO ===');