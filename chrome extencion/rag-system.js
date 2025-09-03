// rag-system.js - Sistema RAG (Retrieval Augmented Generation) para CRM
class CRMRAGSystem {
    constructor() {
        this.storageKey = 'crm_rag_data';
        this.maxStorageSize = 50 * 1024 * 1024; // 50MB límite
        this.conversationIndex = new Map(); // Índice en memoria
        this.initialized = false;
        
        this.init();
    }
    
    async init() {
        await this.loadFromStorage();
        this.initialized = true;
        console.log('[RAG] Sistema inicializado con', this.conversationIndex.size, 'conversaciones');
    }
    
    // Cargar datos desde Chrome Storage
    async loadFromStorage() {
        return new Promise((resolve) => {
            chrome.storage.local.get([this.storageKey], (result) => {
                if (result[this.storageKey]) {
                    const data = result[this.storageKey];
                    
                    // Reconstruir índice desde datos guardados
                    for (const [id, conversation] of Object.entries(data)) {
                        this.conversationIndex.set(id, {
                            ...conversation,
                            embedding: new Float32Array(conversation.embedding || []),
                            timestamp: new Date(conversation.timestamp)
                        });
                    }
                }
                resolve();
            });
        });
    }
    
    // Guardar datos en Chrome Storage
    async saveToStorage() {
        const dataToSave = {};
        
        for (const [id, conversation] of this.conversationIndex.entries()) {
            dataToSave[id] = {
                ...conversation,
                embedding: Array.from(conversation.embedding),
                timestamp: conversation.timestamp.toISOString()
            };
        }
        
        // Verificar tamaño antes de guardar
        const dataSize = JSON.stringify(dataToSave).length;
        if (dataSize > this.maxStorageSize) {
            await this.cleanup();
        }
        
        chrome.storage.local.set({ [this.storageKey]: dataToSave });
    }
    
    // Indexar nueva conversación
    async indexConversation(data) {
        if (!this.initialized) await this.init();
        
        const conversationId = this.generateId(data);
        const embedding = await this.generateEmbedding(data);
        const keywords = this.extractKeywords(data);
        
        const conversation = {
            id: conversationId,
            url: data.url_completa,
            title: data.titulo_pagina,
            action: data.accion,
            content: data.content || '',
            keywords: keywords,
            embedding: embedding,
            timestamp: new Date(),
            accessCount: 0,
            relevanceScore: 1.0
        };
        
        this.conversationIndex.set(conversationId, conversation);
        await this.saveToStorage();
        
        console.log('[RAG] Conversación indexada:', conversationId);
        return conversationId;
    }
    
    // Buscar conversaciones similares
    async searchSimilar(query, limit = 5) {
        if (!this.initialized) await this.init();
        
        const queryEmbedding = await this.generateEmbedding({ content: query });
        const results = [];
        
        for (const [id, conversation] of this.conversationIndex.entries()) {
            const similarity = this.cosineSimilarity(queryEmbedding, conversation.embedding);
            
            if (similarity > 0.3) { // Umbral de similitud
                results.push({
                    ...conversation,
                    similarity: similarity
                });
            }
        }
        
        // Ordenar por similitud y relevancia
        results.sort((a, b) => {
            const scoreA = a.similarity * a.relevanceScore;
            const scoreB = b.similarity * b.relevanceScore;
            return scoreB - scoreA;
        });
        
        return results.slice(0, limit);
    }
    
    // Generar respuesta aumentada con contexto
    async generateAugmentedResponse(query, action) {
        const similarConversations = await this.searchSimilar(query);
        
        if (similarConversations.length === 0) {
            return this.generateStandardPrompt(query, action);
        }
        
        // Construir contexto desde conversaciones similares
        const context = this.buildContext(similarConversations);
        
        // Generar prompt aumentado
        const augmentedPrompt = this.buildAugmentedPrompt(query, action, context);
        
        console.log('[RAG] Respuesta aumentada generada con', similarConversations.length, 'conversaciones de contexto');
        
        return augmentedPrompt;
    }
    
    // Construir contexto desde conversaciones similares
    buildContext(conversations) {
        const context = {
            similar_urls: [],
            common_keywords: new Set(),
            previous_actions: [],
            relevant_content: []
        };
        
        for (const conv of conversations) {
            context.similar_urls.push({
                url: conv.url,
                title: conv.title,
                similarity: conv.similarity
            });
            
            conv.keywords.forEach(keyword => context.common_keywords.add(keyword));
            context.previous_actions.push(conv.action);
            
            if (conv.content) {
                context.relevant_content.push(conv.content.substring(0, 200));
            }
        }
        
        context.common_keywords = Array.from(context.common_keywords);
        return context;
    }
    
    // Construir prompt aumentado con contexto
    buildAugmentedPrompt(query, action, context) {
        const basePrompt = this.generateStandardPrompt(query, action);
        
        const contextPrompt = `
        
CONTEXTO DE CONVERSACIONES PREVIAS:
- URLs similares visitadas: ${context.similar_urls.slice(0, 3).map(u => u.title).join(', ')}
- Palabras clave comunes: ${context.common_keywords.slice(0, 10).join(', ')}
- Acciones previas: ${[...new Set(context.previous_actions)].join(', ')}

CONTENIDO RELEVANTE ANTERIOR:
${context.relevant_content.slice(0, 2).join('\n\n')}

Con base en este contexto histórico, proporciona una respuesta más personalizada y específica.`;
        
        return basePrompt + contextPrompt;
    }
    
    // Generar prompt estándar (fallback)
    generateStandardPrompt(query, action) {
        const prompts = {
            'resumir': `
Analiza la siguiente página web y crea un resumen ejecutivo profesional:

URL: ${query.url || 'No disponible'}
Título: ${query.title || 'No disponible'}
Contenido: ${query.content || 'Información limitada disponible'}

Proporciona:
1. Resumen ejecutivo (2-3 párrafos)
2. Puntos clave principales
3. Información de contacto si está disponible
4. Oportunidades de negocio potenciales
5. Próximos pasos recomendados`,

            'speech_de_venta': `
Basado en la información de esta página web, crea un speech de venta personalizado:

URL: ${query.url || 'No disponible'}
Título: ${query.title || 'No disponible'}
Contenido: ${query.content || 'Información limitada disponible'}

Genera un speech que incluya:
1. Apertura personalizada y engaging
2. Identificación de pain points del prospect
3. Presentación de solución con beneficios específicos
4. Llamada a la acción clara y directa
5. Manejo de posibles objeciones

Tono: Profesional pero conversacional, enfocado en generar confianza y value.`
        };
        
        return prompts[action] || prompts['resumir'];
    }
    
    // Generar embedding simple (simulado - en producción usar APIs como OpenAI)
    async generateEmbedding(data) {
        const text = `${data.titulo_pagina || ''} ${data.content || ''} ${data.url_completa || ''}`;
        
        // Embedding simplificado usando hashing de características
        const words = text.toLowerCase()
            .replace(/[^\w\s]/g, '')
            .split(/\s+/)
            .filter(w => w.length > 2);
        
        const embedding = new Float32Array(128); // Vector de 128 dimensiones
        
        for (const word of words) {
            const hash = this.simpleHash(word);
            for (let i = 0; i < embedding.length; i++) {
                embedding[i] += Math.sin(hash + i) * 0.1;
            }
        }
        
        // Normalizar vector
        const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
        if (magnitude > 0) {
            for (let i = 0; i < embedding.length; i++) {
                embedding[i] /= magnitude;
            }
        }
        
        return embedding;
    }
    
    // Extraer palabras clave
    extractKeywords(data) {
        const text = `${data.titulo_pagina || ''} ${data.content || ''}`.toLowerCase();
        const words = text.replace(/[^\w\s]/g, '').split(/\s+/);
        
        // Filtrar stop words básicas
        const stopWords = new Set(['el', 'la', 'de', 'que', 'y', 'a', 'en', 'un', 'es', 'se', 'no', 'te', 'lo', 'le', 'da', 'su', 'por', 'son', 'con', 'para', 'como', 'las', 'del', 'los', 'una', 'por', 'más', 'pero', 'sus', 'han', 'muy', 'está', 'fue', 'son', 'entre', 'cuando', 'todo', 'esta', 'ser', 'desde', 'así']);
        
        const keywords = words
            .filter(word => word.length > 3 && !stopWords.has(word))
            .reduce((acc, word) => {
                acc[word] = (acc[word] || 0) + 1;
                return acc;
            }, {});
        
        return Object.keys(keywords)
            .sort((a, b) => keywords[b] - keywords[a])
            .slice(0, 10);
    }
    
    // Calcular similitud coseno
    cosineSimilarity(vecA, vecB) {
        if (vecA.length !== vecB.length) return 0;
        
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;
        
        for (let i = 0; i < vecA.length; i++) {
            dotProduct += vecA[i] * vecB[i];
            normA += vecA[i] * vecA[i];
            normB += vecB[i] * vecB[i];
        }
        
        if (normA === 0 || normB === 0) return 0;
        
        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    }
    
    // Hash simple para palabras
    simpleHash(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit integer
        }
        return Math.abs(hash);
    }
    
    // Generar ID único para conversación
    generateId(data) {
        const str = `${data.url_completa}_${data.accion}_${Date.now()}`;
        return this.simpleHash(str).toString(36);
    }
    
    // Limpiar datos antiguos para mantener tamaño
    async cleanup() {
        const conversations = Array.from(this.conversationIndex.values());
        
        // Ordenar por relevancia (acceso reciente y frecuencia)
        conversations.sort((a, b) => {
            const scoreA = a.relevanceScore * Math.log(a.accessCount + 1);
            const scoreB = b.relevanceScore * Math.log(b.accessCount + 1);
            return scoreB - scoreA;
        });
        
        // Mantener solo el 70% de las conversaciones más relevantes
        const keepCount = Math.floor(conversations.length * 0.7);
        const toKeep = conversations.slice(0, keepCount);
        
        this.conversationIndex.clear();
        toKeep.forEach(conv => this.conversationIndex.set(conv.id, conv));
        
        console.log('[RAG] Limpieza completada. Conversaciones mantenidas:', toKeep.length);
    }
    
    // Actualizar relevancia basada en uso
    updateRelevance(conversationId, feedback) {
        if (this.conversationIndex.has(conversationId)) {
            const conversation = this.conversationIndex.get(conversationId);
            conversation.accessCount++;
            
            if (feedback === 'positive') {
                conversation.relevanceScore *= 1.1;
            } else if (feedback === 'negative') {
                conversation.relevanceScore *= 0.9;
            }
            
            this.saveToStorage();
        }
    }
    
    // Obtener estadísticas del sistema
    getStats() {
        const conversations = Array.from(this.conversationIndex.values());
        
        return {
            totalConversations: conversations.length,
            averageRelevance: conversations.reduce((sum, c) => sum + c.relevanceScore, 0) / conversations.length,
            mostCommonActions: this.getMostCommonActions(conversations),
            storageUsed: JSON.stringify(Object.fromEntries(this.conversationIndex)).length,
            oldestConversation: Math.min(...conversations.map(c => c.timestamp.getTime())),
            newestConversation: Math.max(...conversations.map(c => c.timestamp.getTime()))
        };
    }
    
    getMostCommonActions(conversations) {
        const actionCounts = conversations.reduce((acc, conv) => {
            acc[conv.action] = (acc[conv.action] || 0) + 1;
            return acc;
        }, {});
        
        return Object.entries(actionCounts)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 5);
    }
}

// Instancia global del sistema RAG
let crmRAG = null;

// Inicializar sistema RAG
async function initializeRAG() {
    if (!crmRAG) {
        crmRAG = new CRMRAGSystem();
        await crmRAG.init();
    }
    return crmRAG;
}

// Exportar para uso en otros archivos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CRMRAGSystem, initializeRAG };
}