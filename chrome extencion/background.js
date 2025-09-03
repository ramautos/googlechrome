// background_simple.js - Sin bucles ni complicaciones
console.log('Background iniciado - APP CLOUDE CRM');

chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    console.log('Background - Mensaje recibido:', request);
    
    if (request.tipo === 'webhook') {
        console.log('Background - Enviando a webhook:', request.url);
        console.log('Background - Datos a enviar:', request.datos);
        
        // Validar datos antes del envío
        if (!request.datos || !request.datos.accion) {
            console.error('Background - Datos inválidos:', request.datos);
            sendResponse({
                success: false,
                error: 'Datos de la solicitud incompletos'
            });
            return true;
        }
        
        // Realizar fetch con timeout y manejo mejorado
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 segundos timeout
        
        // Detectar si el servidor soporta streaming
        const streamingHeaders = {
            'Content-Type': 'application/json',
            'User-Agent': 'APP-CLOUDE-CRM/1.0',
            'Accept': 'text/event-stream, application/json, text/plain'
        };

        // Intentar streaming primero, fallback a request normal
        if (request.datos.enableStreaming !== false) {
            handleStreamingRequest(request, controller, timeoutId, sendResponse);
        } else {
            handleRegularRequest(request, controller, timeoutId, sendResponse);
        }
        
        function handleStreamingRequest(request, controller, timeoutId, sendResponse) {
            fetch(request.url + '?stream=true', {
                method: 'POST',
                headers: streamingHeaders,
                body: JSON.stringify(request.datos),
                signal: controller.signal
            })
            .then(response => {
                console.log('Background - Streaming response status:', response.status);
                
                if (!response.ok) {
                    console.log('Background - Streaming no soportado, usando request normal');
                    handleRegularRequest(request, controller, timeoutId, sendResponse);
                    return;
                }
                
                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let accumulatedData = '';
                let lastUpdate = Date.now();
                
                function processStream() {
                    return reader.read().then(({ done, value }) => {
                        if (done) {
                            clearTimeout(timeoutId);
                            console.log('Background - Stream completado, datos acumulados:', accumulatedData.length);
                            
                            sendResponse({
                                success: true,
                                data: accumulatedData || generateDefaultContent(request.datos),
                                timestamp: new Date().toISOString(),
                                streaming: true,
                                complete: true
                            });
                            return;
                        }
                        
                        const chunk = decoder.decode(value, { stream: true });
                        accumulatedData += chunk;
                        
                        // Enviar updates parciales cada 500ms para evitar spam
                        const now = Date.now();
                        if (now - lastUpdate > 500) {
                            chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
                                chrome.tabs.sendMessage(tabs[0].id, {
                                    type: 'streamingUpdate',
                                    data: accumulatedData,
                                    complete: false
                                }).catch(() => {
                                    // Content script no disponible, continuar silenciosamente
                                });
                            });
                            lastUpdate = now;
                        }
                        
                        return processStream();
                    });
                }
                
                return processStream();
            })
            .catch(error => {
                console.log('Background - Error en streaming, fallback a request normal:', error);
                handleRegularRequest(request, controller, timeoutId, sendResponse);
            });
        }
        
        function handleRegularRequest(request, controller, timeoutId, sendResponse) {
            fetch(request.url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'APP-CLOUDE-CRM/1.0'
                },
                body: JSON.stringify(request.datos),
                signal: controller.signal
            })
            .then(response => {
                clearTimeout(timeoutId);
                console.log('Background - Response status:', response.status);
                console.log('Background - Response headers:', [...response.headers.entries()]);
                
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                
                return response.text();
            })
            .then(data => {
                console.log('Background - Datos recibidos exitosamente, longitud:', data.length);
                console.log('Background - Primeros 200 caracteres:', data.substring(0, 200));
                
                sendResponse({
                    success: true,
                    data: data || generateDefaultContent(request.datos),
                    timestamp: new Date().toISOString(),
                    streaming: false
                });
            })
            .catch(error => {
                clearTimeout(timeoutId);
                console.error('Background - Error en webhook:', error);
                
                let errorMessage = 'Error desconocido';
                if (error.name === 'AbortError') {
                    errorMessage = 'Timeout: La solicitud tardó demasiado tiempo';
                } else if (error.name === 'TypeError') {
                    errorMessage = 'Error de conexión: Verifica tu internet';
                } else if (error.message.includes('HTTP')) {
                    errorMessage = `Error del servidor: ${error.message}`;
                } else {
                    errorMessage = error.message;
                }
                
                sendResponse({
                    success: false,
                    error: errorMessage,
                    timestamp: new Date().toISOString()
                });
            });
        }
        
        function generateDefaultContent(datos) {
            return `
                <div style="padding: 20px; text-align: center;">
                    <h3>✅ Webhook procesado correctamente</h3>
                    <p>La solicitud fue enviada exitosamente al servidor.</p>
                    <p><strong>Acción:</strong> ${datos.accion}</p>
                    <p><strong>URL:</strong> ${datos.url_completa}</p>
                    <p><strong>Hora:</strong> ${new Date().toLocaleString()}</p>
                    <hr style="margin: 20px 0;">
                    <p><small>El servidor procesó la solicitud pero no devolvió contenido específico. 
                    Esto puede indicar que el webhook está configurado para procesamiento en segundo plano.</small></p>
                </div>
            `;
        }
        
        return true; // Mantener canal abierto para respuesta asíncrona
    }
    
    // Otros tipos de mensajes
    console.log('Background - Tipo de mensaje no reconocido:', request.tipo);
    sendResponse({
        success: false,
        error: 'Tipo de mensaje no soportado'
    });
    return true;
});

// Inicializar storage al instalar
chrome.runtime.onInstalled.addListener(function() {
    console.log('Extensión instalada');
    chrome.storage.local.set({
        webhookUrl: 'https://ray.cloude.es/webhook/resumenai'
    });
});