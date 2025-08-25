// background.js - Service Worker para manejar las comunicaciones con webhooks

console.log('Background service worker iniciado - APP CLOUDE CRM');

// Escuchar mensajes desde el popup
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    console.log('Mensaje recibido en background:', request);
    
    if (request.tipo === 'webhook') {
        // Si viene desde la ventana secundaria, necesitamos obtener la URL del webhook desde storage
        if (request.from === 'secondary_window') {
            console.log('Procesando solicitud desde ventana secundaria:', request.datos);
            
            chrome.storage.local.get(['webhookUrl'], function(result) {
                const webhookUrl = result.webhookUrl;
                console.log('URL del webhook obtenida:', webhookUrl);
                
                if (!webhookUrl || webhookUrl === 'https://tu-webhook-url.com/api') {
                    console.error('URL del webhook no configurada o es la URL por defecto');
                    sendResponse({
                        success: false,
                        error: 'URL del webhook no configurada. Configúrala en el popup principal.'
                    });
                    return;
                }
                
                console.log('Enviando datos al webhook:', JSON.stringify(request.datos, null, 2));
                
                // Hacer petición al webhook
                fetch(webhookUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(request.datos)
                })
                .then(response => {
                    console.log('Respuesta del servidor - Status:', response.status);
                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }
                    // Intentar parsear como HTML o texto
                    return response.text();
                })
                .then(data => {
                    console.log('Respuesta del webhook recibida desde ventana secundaria, longitud:', data.length);
                    // Enviar respuesta de vuelta
                    sendResponse({
                        success: true,
                        data: data
                    });
                })
                .catch(error => {
                    console.error('Error al comunicarse con el webhook desde ventana secundaria:', error);
                    sendResponse({
                        success: false,
                        error: error.message
                    });
                });
            });
            
            // Mantener el canal abierto para respuesta asíncrona
            return true;
        } else {
            // Lógica original para el popup principal
            fetch(request.url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(request.datos)
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                // Intentar parsear como HTML o texto
                return response.text();
            })
            .then(data => {
                console.log('Respuesta del webhook recibida');
                // Enviar respuesta de vuelta al popup
                sendResponse({
                    success: true,
                    data: data
                });
            })
            .catch(error => {
                console.error('Error al comunicarse con el webhook:', error);
                sendResponse({
                    success: false,
                    error: error.message
                });
            });
            
            // Mantener el canal abierto para respuesta asíncrona
            return true;
        }
    }
});

// Listener para cuando se instala la extensión
chrome.runtime.onInstalled.addListener(function(details) {
    if (details.reason === 'install') {
        console.log('APP CLOUDE CRM instalado correctamente');
        
        // Inicializar almacenamiento local
        chrome.storage.local.set({
            historialConsultas: [],
            webhookUrl: 'https://tu-webhook-url.com/api' // URL por defecto
        }, function() {
            console.log('Almacenamiento local inicializado');
        });
    } else if (details.reason === 'update') {
        console.log('APP CLOUDE CRM actualizado a la versión', chrome.runtime.getManifest().version);
    }
});

console.log('Background service worker listo');