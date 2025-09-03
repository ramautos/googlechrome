// content-secure.js - Content script seguro con validaciones
(() => {
    'use strict';
    
    // Prevenir múltiples ejecuciones
    if (window.hasCloudeCRMContentScript) return;
    window.hasCloudeCRMContentScript = true;
    
    // Función para obtener información segura de la página
    function getPageInfo() {
        try {
            // Sanitizar título
            const title = document.title ? 
                document.title.trim().substring(0, 500) : 
                'Sin título';
            
            // Validar URL
            const url = window.location.href;
            if (!url || url.length > 2048) {
                throw new Error('URL inválida o demasiado larga');
            }
            
            // Verificar que no es una página sensible
            if (isSensitivePage(url)) {
                throw new Error('Página no compatible por seguridad');
            }
            
            // Obtener metadatos adicionales de forma segura
            const metaInfo = extractMetadata();
            
            return {
                url_completa: url,
                titulo_pagina: title,
                domain: window.location.hostname,
                protocol: window.location.protocol,
                metadata: metaInfo,
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            console.warn('[CRM Content] Error getting page info:', error.message);
            return null;
        }
    }
    
    // Verificar si es una página sensible que no debemos procesar
    function isSensitivePage(url) {
        const sensitivePatterns = [
            /chrome:\/\//,
            /chrome-extension:\/\//,
            /moz-extension:\/\//,
            /^about:/,
            /localhost.*admin/,
            /\/admin\//,
            /\/login/,
            /\/signin/,
            /\/password/,
            /banking/,
            /paypal\.com/,
            /bank\.*/,
            /secure\./
        ];
        
        return sensitivePatterns.some(pattern => pattern.test(url));
    }
    
    // Extraer metadatos de la página de forma segura
    function extractMetadata() {
        const metadata = {};
        
        try {
            // Description meta tag
            const description = document.querySelector('meta[name="description"]');
            if (description && description.content) {
                metadata.description = description.content.substring(0, 300);
            }
            
            // Keywords meta tag
            const keywords = document.querySelector('meta[name="keywords"]');
            if (keywords && keywords.content) {
                metadata.keywords = keywords.content.substring(0, 200);
            }
            
            // Language
            metadata.lang = document.documentElement.lang || 'unknown';
            
            // Page type detection
            metadata.pageType = detectPageType();
            
            // Content summary (first paragraph)
            const firstP = document.querySelector('p');
            if (firstP && firstP.textContent) {
                metadata.summary = firstP.textContent.trim().substring(0, 200);
            }
            
        } catch (error) {
            console.warn('[CRM Content] Error extracting metadata:', error.message);
        }
        
        return metadata;
    }
    
    // Detectar tipo de página
    function detectPageType() {
        const url = window.location.href.toLowerCase();
        const title = document.title.toLowerCase();
        
        if (url.includes('linkedin.com')) return 'linkedin';
        if (url.includes('facebook.com')) return 'facebook';
        if (url.includes('twitter.com') || url.includes('x.com')) return 'twitter';
        if (url.includes('instagram.com')) return 'instagram';
        if (url.includes('whatsapp.com')) return 'whatsapp';
        
        if (title.includes('blog') || url.includes('/blog/')) return 'blog';
        if (title.includes('news') || url.includes('/news/')) return 'news';
        if (url.includes('/product/') || url.includes('/p/')) return 'product';
        if (url.includes('shop') || url.includes('store')) return 'ecommerce';
        
        return 'general';
    }
    
    // Listener para mensajes del popup
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.type === 'getPageInfo') {
            const pageInfo = getPageInfo();
            if (pageInfo) {
                sendResponse({ success: true, data: pageInfo });
            } else {
                sendResponse({ 
                    success: false, 
                    error: 'No se pudo obtener información de la página' 
                });
            }
        }
        
        if (request.type === 'streamingUpdate') {
            showStreamingNotification(request.data, request.complete);
        }
        
        return false;
    });
    
    // Mostrar notificación de streaming (opcional)
    function showStreamingNotification(data, complete) {
        // Solo mostrar si el usuario ha optado por notificaciones
        chrome.storage.local.get(['showStreamingUpdates'], (result) => {
            if (!result.showStreamingUpdates) return;
            
            const notification = document.createElement('div');
            notification.id = 'crm-streaming-notification';
            notification.innerHTML = `
                <div style="
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    background: #007bff;
                    color: white;
                    padding: 10px 15px;
                    border-radius: 5px;
                    font-size: 14px;
                    z-index: 10000;
                    box-shadow: 0 2px 10px rgba(0,0,0,0.3);
                    max-width: 300px;
                ">
                    ${complete ? '✅ Análisis completado' : '⏳ Analizando...'}
                    <button onclick="this.parentElement.parentElement.remove()" style="
                        background: none;
                        border: none;
                        color: white;
                        float: right;
                        font-size: 16px;
                        cursor: pointer;
                        margin-left: 10px;
                    ">×</button>
                </div>
            `;
            
            // Remover notificación anterior
            const existing = document.getElementById('crm-streaming-notification');
            if (existing) existing.remove();
            
            document.body.appendChild(notification);
            
            // Auto-remove después de 3 segundos si está completo
            if (complete) {
                setTimeout(() => {
                    const notif = document.getElementById('crm-streaming-notification');
                    if (notif) notif.remove();
                }, 3000);
            }
        });
    }
    
    // Detectar si la página cambió (para SPAs)
    let currentUrl = window.location.href;
    const observer = new MutationObserver(() => {
        if (window.location.href !== currentUrl) {
            currentUrl = window.location.href;
            // Reset flag para permitir nueva ejecución
            window.hasCloudeCRMContentScript = false;
        }
    });
    
    observer.observe(document.body, { 
        childList: true, 
        subtree: true 
    });
    
    console.log('[CRM Content] Secure content script loaded for:', window.location.hostname);
})();