// popup-modern.js - Popup modernizado con sistema RAG y mejores prácticas
class ModernCRMPopup {
    constructor() {
        this.ragSystem = null;
        this.currentTabInfo = null;
        this.isProcessing = false;
        
        this.init();
    }
    
    async init() {
        try {
            // Inicializar sistema RAG
            this.ragSystem = await initializeRAG();
            
            // Configurar event listeners
            this.setupEventListeners();
            
            // Obtener información de la pestaña actual
            await this.getCurrentTabInfo();
            
            // Actualizar UI inicial
            this.updateUI();
            
            console.log('[CRM Popup] Inicialización completada');
        } catch (error) {
            console.error('[CRM Popup] Error en inicialización:', error);
            this.showError('Error al inicializar la extensión');
        }
    }
    
    setupEventListeners() {
        // Botones principales
        document.getElementById('btn-resumir')?.addEventListener('click', () => {
            this.processAction('resumir');
        });
        
        document.getElementById('btn-speech')?.addEventListener('click', () => {
            this.processAction('speech_de_venta');
        });
        
        // Botones de configuración
        document.getElementById('btn-settings')?.addEventListener('click', () => {
            this.openSettings();
        });
        
        document.getElementById('btn-history')?.addEventListener('click', () => {
            this.showHistory();
        });
        
        // Búsqueda RAG
        const searchInput = document.getElementById('rag-search');
        if (searchInput) {
            let searchTimeout;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    this.searchRAG(e.target.value);
                }, 300);
            });
        }
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch(e.key) {
                    case '1':
                        e.preventDefault();
                        this.processAction('resumir');
                        break;
                    case '2':
                        e.preventDefault();
                        this.processAction('speech_de_venta');
                        break;
                }
            }
        });
    }
    
    async getCurrentTabInfo() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            if (tab) {
                // Obtener información desde content script
                const response = await chrome.tabs.sendMessage(tab.id, { 
                    type: 'getPageInfo' 
                });
                
                if (response && response.success) {
                    this.currentTabInfo = {
                        ...response.data,
                        tabId: tab.id
                    };
                } else {
                    // Fallback usando información básica del tab
                    this.currentTabInfo = {
                        url_completa: tab.url,
                        titulo_pagina: tab.title,
                        domain: new URL(tab.url).hostname,
                        tabId: tab.id
                    };
                }
            }
        } catch (error) {
            console.warn('[CRM Popup] Error obteniendo info de pestaña:', error);
            this.currentTabInfo = null;
        }
    }
    
    updateUI() {
        // Actualizar información de la página actual
        const pageTitle = document.getElementById('current-page-title');
        const pageUrl = document.getElementById('current-page-url');
        const pageType = document.getElementById('page-type');
        
        if (this.currentTabInfo) {
            if (pageTitle) pageTitle.textContent = this.currentTabInfo.titulo_pagina || 'Sin título';
            if (pageUrl) pageUrl.textContent = this.currentTabInfo.domain || 'Dominio desconocido';
            if (pageType) pageType.textContent = this.currentTabInfo.metadata?.pageType || 'general';
            
            // Habilitar botones
            document.getElementById('btn-resumir')?.removeAttribute('disabled');
            document.getElementById('btn-speech')?.removeAttribute('disabled');
        } else {
            if (pageTitle) pageTitle.textContent = 'Página no compatible';
            if (pageUrl) pageUrl.textContent = 'No se puede acceder a esta página';
            
            // Deshabilitar botones
            document.getElementById('btn-resumir')?.setAttribute('disabled', 'true');
            document.getElementById('btn-speech')?.setAttribute('disabled', 'true');
        }
        
        // Mostrar sugerencias RAG
        this.showRAGSuggestions();
    }
    
    async processAction(action) {
        if (this.isProcessing || !this.currentTabInfo) return;
        
        this.isProcessing = true;
        this.showProcessing(true, action);
        
        try {
            // Generar prompt aumentado con RAG
            const augmentedData = await this.ragSystem.generateAugmentedResponse(
                this.currentTabInfo, 
                action
            );
            
            // Indexar conversación actual
            await this.ragSystem.indexConversation({
                ...this.currentTabInfo,
                accion: action
            });
            
            // Enviar request al background script
            const response = await chrome.runtime.sendMessage({
                tipo: 'webhook',
                datos: {
                    accion: action,
                    url_completa: this.currentTabInfo.url_completa,
                    titulo_pagina: this.currentTabInfo.titulo_pagina,
                    metadata: this.currentTabInfo.metadata,
                    rag_prompt: augmentedData,
                    timestamp: new Date().toISOString()
                }
            });
            
            if (response && response.success) {
                // Guardar resultado en storage
                await this.saveResult(action, response.data);
                
                // Abrir ventana de resultados
                this.openResultWindow(response.data, response.metadata);
                
                // Actualizar feedback de RAG
                this.ragSystem.updateRelevance(
                    this.ragSystem.generateId({...this.currentTabInfo, accion: action}), 
                    'positive'
                );
                
                // Cerrar popup
                window.close();
            } else {
                throw new Error(response?.error || 'Error desconocido en el servidor');
            }
            
        } catch (error) {
            console.error('[CRM Popup] Error procesando acción:', error);
            this.showError(error.message);
            
            // Feedback negativo para RAG
            this.ragSystem.updateRelevance(
                this.ragSystem.generateId({...this.currentTabInfo, accion: action}), 
                'negative'
            );
        } finally {
            this.isProcessing = false;
            this.showProcessing(false);
        }
    }
    
    async showRAGSuggestions() {
        if (!this.currentTabInfo || !this.ragSystem) return;
        
        try {
            const similar = await this.ragSystem.searchSimilar(
                this.currentTabInfo.titulo_pagina || this.currentTabInfo.url_completa,
                3
            );
            
            const suggestionsContainer = document.getElementById('rag-suggestions');
            if (suggestionsContainer && similar.length > 0) {
                suggestionsContainer.innerHTML = `
                    <h4>💡 Conversaciones similares:</h4>
                    ${similar.map(conv => `
                        <div class="suggestion-item" data-id="${conv.id}">
                            <div class="suggestion-title">${this.truncate(conv.title, 40)}</div>
                            <div class="suggestion-meta">
                                ${conv.action} • ${(conv.similarity * 100).toFixed(0)}% similar
                            </div>
                        </div>
                    `).join('')}
                `;
                
                // Event listeners para sugerencias
                suggestionsContainer.querySelectorAll('.suggestion-item').forEach(item => {
                    item.addEventListener('click', () => {
                        const convId = item.getAttribute('data-id');
                        this.showConversationDetails(convId);
                    });
                });
                
                suggestionsContainer.style.display = 'block';
            }
        } catch (error) {
            console.warn('[CRM Popup] Error mostrando sugerencias RAG:', error);
        }
    }
    
    async searchRAG(query) {
        if (!query.trim() || !this.ragSystem) return;
        
        try {
            const results = await this.ragSystem.searchSimilar(query, 5);
            const searchResults = document.getElementById('search-results');
            
            if (searchResults) {
                if (results.length > 0) {
                    searchResults.innerHTML = `
                        <h4>🔍 Resultados de búsqueda:</h4>
                        ${results.map(conv => `
                            <div class="search-result-item" data-id="${conv.id}">
                                <div class="result-title">${this.truncate(conv.title, 50)}</div>
                                <div class="result-meta">
                                    ${conv.action} • ${(conv.similarity * 100).toFixed(0)}% relevante
                                </div>
                                <div class="result-url">${this.truncate(conv.url, 60)}</div>
                            </div>
                        `).join('')}
                    `;
                } else {
                    searchResults.innerHTML = '<div class="no-results">No se encontraron resultados</div>';
                }
                searchResults.style.display = 'block';
            }
        } catch (error) {
            console.warn('[CRM Popup] Error en búsqueda RAG:', error);
        }
    }
    
    showProcessing(show, action = '') {
        const processingDiv = document.getElementById('processing-indicator');
        const mainButtons = document.querySelector('.main-buttons');
        
        if (show) {
            if (processingDiv) {
                processingDiv.innerHTML = `
                    <div class="processing-animation">
                        <div class="spinner"></div>
                        <div class="processing-text">
                            Procesando ${action === 'resumir' ? 'resumen' : 'speech de venta'}...
                        </div>
                    </div>
                `;
                processingDiv.style.display = 'block';
            }
            
            if (mainButtons) mainButtons.style.opacity = '0.5';
            
            // Deshabilitar botones
            document.getElementById('btn-resumir')?.setAttribute('disabled', 'true');
            document.getElementById('btn-speech')?.setAttribute('disabled', 'true');
        } else {
            if (processingDiv) processingDiv.style.display = 'none';
            if (mainButtons) mainButtons.style.opacity = '1';
            
            // Habilitar botones si hay información de página
            if (this.currentTabInfo) {
                document.getElementById('btn-resumir')?.removeAttribute('disabled');
                document.getElementById('btn-speech')?.removeAttribute('disabled');
            }
        }
    }
    
    showError(message) {
        const errorDiv = document.getElementById('error-message');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
            
            setTimeout(() => {
                errorDiv.style.display = 'none';
            }, 5000);
        }
    }
    
    async saveResult(action, data) {
        const result = {
            id: Date.now().toString(),
            action: action,
            url: this.currentTabInfo.url_completa,
            title: this.currentTabInfo.titulo_pagina,
            data: data,
            timestamp: new Date().toISOString()
        };
        
        chrome.storage.local.get(['crm_results'], (storage) => {
            const results = storage.crm_results || [];
            results.unshift(result);
            
            // Mantener solo los últimos 50 resultados
            if (results.length > 50) {
                results.splice(50);
            }
            
            chrome.storage.local.set({ crm_results: results });
        });
    }
    
    openResultWindow(data, metadata = {}) {
        const resultWindow = chrome.windows.create({
            url: chrome.runtime.getURL('result_window.html') + 
                 `?data=${encodeURIComponent(data)}&metadata=${encodeURIComponent(JSON.stringify(metadata))}`,
            type: 'popup',
            width: 800,
            height: 600,
            left: 100,
            top: 100
        });
    }
    
    openSettings() {
        chrome.tabs.create({
            url: chrome.runtime.getURL('settings.html')
        });
    }
    
    showHistory() {
        chrome.tabs.create({
            url: chrome.runtime.getURL('history.html')
        });
    }
    
    truncate(str, length) {
        if (!str) return '';
        return str.length > length ? str.substring(0, length) + '...' : str;
    }
    
    async showConversationDetails(conversationId) {
        // Implementar modal o nueva vista con detalles de conversación
        console.log('[CRM Popup] Mostrando detalles de conversación:', conversationId);
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    new ModernCRMPopup();
});

// Manejar errores globales
window.addEventListener('error', (event) => {
    console.error('[CRM Popup] Error global:', event.error);
});

// Manejar promesas rechazadas
window.addEventListener('unhandledrejection', (event) => {
    console.error('[CRM Popup] Promesa rechazada:', event.reason);
    event.preventDefault();
});