// content_simple.js - Minimalista con streaming support
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    if (request.action === 'getPageInfo') {
        sendResponse({
            success: true,
            url: window.location.href,
            title: document.title
        });
    }
    
    // Manejar actualizaciones de streaming
    if (request.type === 'streamingUpdate') {
        console.log('Content script - Update streaming recibido:', request.data?.length || 0);
        
        // Notificar a la interfaz sobre el progreso del streaming
        const progressEvent = new CustomEvent('streamingProgress', {
            detail: {
                data: request.data,
                complete: request.complete,
                timestamp: Date.now()
            }
        });
        
        document.dispatchEvent(progressEvent);
        sendResponse({ received: true });
    }
    
    return true;
});