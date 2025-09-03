const { searchPoints, getCollectionInfo } = require('../config/qdrant');
const EmbeddingService = require('./embeddingService');
const Conversation = require('../models/Conversation');
const WebPage = require('../models/WebPage');
const logger = require('../utils/logger');
const { getCachedResponse, cacheGeneratedResponse } = require('../config/redis');
const crypto = require('crypto');

class RetrievalService {
    constructor() {
        this.embeddingService = new EmbeddingService();
        this.defaultTopK = parseInt(process.env.RETRIEVAL_TOP_K) || 5;
        this.defaultThreshold = parseFloat(process.env.RELEVANCE_THRESHOLD) || 0.7;
    }

    // Búsqueda semántica principal
    async semanticSearch(query, options = {}) {
        try {
            const {
                topK = this.defaultTopK,
                threshold = this.defaultThreshold,
                filters = {},
                includeConversations = true,
                includeWebPages = true,
                contextSize = 4000
            } = options;

            logger.info(`Iniciando búsqueda semántica para: "${query.substring(0, 100)}..."`);

            // Generar embedding de la consulta
            const queryEmbedding = await this.embeddingService.generateEmbedding(query);
            
            // Construir filtros para Qdrant
            const qdrantFilter = this.buildQdrantFilter(filters, includeConversations, includeWebPages);
            
            // Realizar búsqueda vectorial
            const vectorResults = await searchPoints(
                queryEmbedding.embedding,
                qdrantFilter,
                topK * 2, // Obtener más resultados para filtrar después
                threshold
            );

            if (vectorResults.length === 0) {
                logger.warn('No se encontraron resultados con el threshold especificado');
                return {
                    query,
                    results: [],
                    totalResults: 0,
                    processingTime: 0,
                    queryEmbedding: queryEmbedding
                };
            }

            // Procesar y enriquecer resultados
            const enrichedResults = await this.enrichResults(vectorResults, topK);
            
            // Reranking inteligente
            const rankedResults = this.rerankResults(enrichedResults, query);
            
            // Generar contexto consolidado
            const context = this.generateContext(rankedResults, contextSize);

            const response = {
                query,
                results: rankedResults,
                totalResults: rankedResults.length,
                context,
                metadata: {
                    threshold,
                    topK,
                    filters,
                    queryTokens: queryEmbedding.tokenCount,
                    model: queryEmbedding.model
                },
                processingTime: Date.now() - performance.now()
            };

            logger.info(`Búsqueda completada: ${rankedResults.length} resultados relevantes`);
            return response;

        } catch (error) {
            logger.error('Error en búsqueda semántica:', error);
            throw new Error(`Error en búsqueda semántica: ${error.message}`);
        }
    }

    // Búsqueda conversacional con historial
    async conversationalSearch(query, conversationId, options = {}) {
        try {
            const {
                useMemory = true,
                memoryWeight = 0.3,
                maxHistoryMessages = 10
            } = options;

            // Obtener conversación actual para contexto
            const conversation = await Conversation.findOne({ id: conversationId });
            let enhancedQuery = query;
            
            if (conversation && useMemory) {
                // Crear consulta enriquecida con contexto conversacional
                const recentMessages = conversation.messages
                    .slice(-maxHistoryMessages)
                    .map(msg => `${msg.sender}: ${msg.text}`)
                    .join('\n');
                
                enhancedQuery = `Contexto de conversación con ${conversation.contact.name}:\n${recentMessages}\n\nConsulta actual: ${query}`;
            }

            // Realizar búsqueda semántica estándar
            const searchResults = await this.semanticSearch(enhancedQuery, {
                ...options,
                filters: {
                    ...options.filters,
                    // Priorizar resultados de la misma conversación
                    conversation_id: conversationId
                }
            });

            // Si hay conversación, realizar búsqueda híbrida
            if (conversation) {
                const hybridResults = await this.hybridSearch(query, conversationId, options);
                searchResults.results = this.combineResults(searchResults.results, hybridResults, memoryWeight);
            }

            return searchResults;

        } catch (error) {
            logger.error('Error en búsqueda conversacional:', error);
            throw error;
        }
    }

    // Búsqueda híbrida (semántica + keyword + filtros)
    async hybridSearch(query, conversationId = null, options = {}) {
        try {
            // Búsqueda semántica
            const semanticResults = await this.semanticSearch(query, options);
            
            // Búsqueda por keywords en MongoDB
            const keywordResults = await this.keywordSearch(query, conversationId, options);
            
            // Combinar y desduplicar resultados
            const combinedResults = this.combineAndDeduplicateResults(
                semanticResults.results,
                keywordResults,
                options.hybridWeight || 0.7
            );

            return {
                ...semanticResults,
                results: combinedResults,
                searchType: 'hybrid',
                keywordResults: keywordResults.length
            };

        } catch (error) {
            logger.error('Error en búsqueda híbrida:', error);
            throw error;
        }
    }

    // Búsqueda por palabras clave en MongoDB
    async keywordSearch(query, conversationId = null, options = {}) {
        try {
            const { topK = 10 } = options;
            const searchTerms = query.toLowerCase().split(/\s+/).filter(term => term.length > 2);
            
            const results = [];
            
            // Buscar en conversaciones
            if (options.includeConversations !== false) {
                const conversationQuery = {
                    $text: { $search: query },
                    ...(conversationId && { id: conversationId })
                };
                
                const conversations = await Conversation.find(
                    conversationQuery,
                    { score: { $meta: 'textScore' } }
                )
                .sort({ score: { $meta: 'textScore' } })
                .limit(topK);
                
                for (const conv of conversations) {
                    results.push({
                        id: conv.id,
                        type: 'conversation',
                        title: `Conversación con ${conv.contact.name}`,
                        content: conv.summary || conv.generateSummary(),
                        score: conv.score || 0.5,
                        metadata: {
                            phone: conv.phoneNumber,
                            messageCount: conv.analytics.totalMessages,
                            lastActivity: conv.analytics.lastActivity
                        }
                    });
                }
            }
            
            // Buscar en páginas web
            if (options.includeWebPages !== false) {
                const webPages = await WebPage.find(
                    { $text: { $search: query } },
                    { score: { $meta: 'textScore' } }
                )
                .sort({ score: { $meta: 'textScore' } })
                .limit(topK);
                
                for (const page of webPages) {
                    results.push({
                        id: page._id,
                        type: 'webpage',
                        title: page.title,
                        content: page.summary || page.cleanContent.substring(0, 500) + '...',
                        score: page.score || 0.5,
                        metadata: {
                            url: page.url,
                            domain: page.domain,
                            wordCount: page.metadata.wordCount,
                            lastUpdated: page.lastUpdated
                        }
                    });
                }
            }
            
            return results.sort((a, b) => b.score - a.score).slice(0, topK);

        } catch (error) {
            logger.error('Error en búsqueda por keywords:', error);
            return [];
        }
    }

    // Búsqueda por similitud de conversaciones
    async findSimilarConversations(conversationId, options = {}) {
        try {
            const { topK = 5, threshold = 0.8 } = options;
            
            // Obtener conversación de referencia
            const referenceConv = await Conversation.findOne({ id: conversationId });
            if (!referenceConv) {
                throw new Error(`Conversación ${conversationId} no encontrada`);
            }

            // Generar embedding del resumen de la conversación
            const summary = referenceConv.summary || referenceConv.generateSummary();
            const embedding = await this.embeddingService.generateEmbedding(summary);

            // Buscar conversaciones similares
            const results = await this.semanticSearch(summary, {
                topK: topK + 1, // +1 porque se excluirá la conversación de referencia
                threshold,
                filters: {
                    type: 'conversation',
                    conversation_id: { $ne: conversationId } // Excluir la conversación actual
                }
            });

            return {
                referenceConversation: {
                    id: conversationId,
                    summary,
                    contact: referenceConv.contact
                },
                similarConversations: results.results.filter(r => r.metadata.conversation_id !== conversationId),
                searchMetadata: results.metadata
            };

        } catch (error) {
            logger.error('Error buscando conversaciones similares:', error);
            throw error;
        }
    }

    // Enriquecer resultados con datos adicionales
    async enrichResults(vectorResults, limit) {
        const enriched = [];
        
        for (const result of vectorResults.slice(0, limit)) {
            try {
                const enrichedResult = {
                    id: result.id,
                    score: result.score,
                    payload: result.payload,
                    type: result.payload.type || 'unknown'
                };

                // Enriquecer según el tipo
                if (result.payload.type === 'conversation') {
                    const conversation = await Conversation.findOne({ 
                        id: result.payload.conversation_id 
                    });
                    
                    if (conversation) {
                        enrichedResult.title = `Conversación con ${conversation.contact.name}`;
                        enrichedResult.content = result.payload.text;
                        enrichedResult.metadata = {
                            phone: conversation.phoneNumber,
                            messageCount: conversation.analytics.totalMessages,
                            lastActivity: conversation.analytics.lastActivity,
                            status: conversation.status,
                            tags: conversation.tags
                        };
                    }
                } else if (result.payload.type === 'webpage') {
                    const webPage = await WebPage.findOne({ 
                        url: result.payload.url 
                    });
                    
                    if (webPage) {
                        enrichedResult.title = webPage.title;
                        enrichedResult.content = result.payload.text;
                        enrichedResult.metadata = {
                            url: webPage.url,
                            domain: webPage.domain,
                            wordCount: webPage.metadata.wordCount,
                            category: webPage.category,
                            tags: webPage.tags
                        };
                    }
                }

                enriched.push(enrichedResult);
                
            } catch (error) {
                logger.warn(`Error enriqueciendo resultado ${result.id}:`, error);
                // Incluir resultado básico si hay error
                enriched.push({
                    id: result.id,
                    score: result.score,
                    title: result.payload.title || 'Sin título',
                    content: result.payload.text || '',
                    type: result.payload.type || 'unknown',
                    metadata: result.payload
                });
            }
        }

        return enriched;
    }

    // Reranking inteligente de resultados
    rerankResults(results, originalQuery) {
        return results
            .map(result => {
                let relevanceScore = result.score;
                
                // Boost por recencia (conversaciones)
                if (result.type === 'conversation' && result.metadata.lastActivity) {
                    const daysSinceActivity = (Date.now() - new Date(result.metadata.lastActivity)) / (1000 * 60 * 60 * 24);
                    if (daysSinceActivity < 1) relevanceScore *= 1.2;
                    else if (daysSinceActivity < 7) relevanceScore *= 1.1;
                }
                
                // Boost por coincidencia exacta de términos
                const queryTerms = originalQuery.toLowerCase().split(/\s+/);
                const contentLower = result.content.toLowerCase();
                const exactMatches = queryTerms.filter(term => contentLower.includes(term)).length;
                const exactMatchBoost = (exactMatches / queryTerms.length) * 0.1;
                relevanceScore += exactMatchBoost;
                
                // Penalizar por contenido muy corto
                if (result.content.length < 100) {
                    relevanceScore *= 0.9;
                }

                return {
                    ...result,
                    finalScore: relevanceScore,
                    originalScore: result.score
                };
            })
            .sort((a, b) => b.finalScore - a.finalScore);
    }

    // Generar contexto consolidado para el LLM
    generateContext(results, maxLength = 4000) {
        let context = '';
        let currentLength = 0;
        
        const contextParts = [];
        
        for (const result of results) {
            const part = `[${result.type.toUpperCase()}] ${result.title}\n${result.content}\n---\n`;
            
            if (currentLength + part.length > maxLength) {
                break;
            }
            
            contextParts.push(part);
            currentLength += part.length;
        }
        
        context = contextParts.join('\n');
        
        return {
            text: context,
            length: currentLength,
            sources: results.length,
            truncated: results.length > contextParts.length
        };
    }

    // Construir filtros para Qdrant
    buildQdrantFilter(filters, includeConversations, includeWebPages) {
        const conditions = [];
        
        // Filtros de tipo de contenido
        if (includeConversations && includeWebPages) {
            // Incluir ambos tipos
        } else if (includeConversations) {
            conditions.push({
                key: 'type',
                match: { value: 'conversation' }
            });
        } else if (includeWebPages) {
            conditions.push({
                key: 'type',
                match: { value: 'webpage' }
            });
        }
        
        // Filtros adicionales
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== null && value !== undefined) {
                conditions.push({
                    key,
                    match: { value }
                });
            }
        });
        
        return conditions.length > 0 ? { must: conditions } : null;
    }

    // Combinar resultados de diferentes fuentes
    combineResults(semanticResults, memoryResults, memoryWeight = 0.3) {
        const combined = new Map();
        
        // Agregar resultados semánticos
        semanticResults.forEach(result => {
            combined.set(result.id, {
                ...result,
                semanticScore: result.score,
                memoryScore: 0,
                finalScore: result.score * (1 - memoryWeight)
            });
        });
        
        // Agregar/combinar resultados de memoria
        memoryResults.forEach(result => {
            if (combined.has(result.id)) {
                const existing = combined.get(result.id);
                existing.memoryScore = result.score;
                existing.finalScore = existing.semanticScore * (1 - memoryWeight) + result.score * memoryWeight;
            } else {
                combined.set(result.id, {
                    ...result,
                    semanticScore: 0,
                    memoryScore: result.score,
                    finalScore: result.score * memoryWeight
                });
            }
        });
        
        return Array.from(combined.values()).sort((a, b) => b.finalScore - a.finalScore);
    }

    // Combinar y desduplicar resultados híbridos
    combineAndDeduplicateResults(semanticResults, keywordResults, semanticWeight = 0.7) {
        const combined = new Map();
        
        // Agregar resultados semánticos
        semanticResults.forEach(result => {
            combined.set(result.id, {
                ...result,
                semanticScore: result.score,
                keywordScore: 0,
                finalScore: result.score * semanticWeight
            });
        });
        
        // Agregar resultados de keywords
        keywordResults.forEach(result => {
            if (combined.has(result.id)) {
                const existing = combined.get(result.id);
                existing.keywordScore = result.score;
                existing.finalScore = existing.semanticScore * semanticWeight + result.score * (1 - semanticWeight);
            } else {
                combined.set(result.id, {
                    ...result,
                    semanticScore: 0,
                    keywordScore: result.score,
                    finalScore: result.score * (1 - semanticWeight)
                });
            }
        });
        
        return Array.from(combined.values()).sort((a, b) => b.finalScore - a.finalScore);
    }

    // Obtener estadísticas de la colección vectorial
    async getCollectionStats() {
        try {
            const info = await getCollectionInfo();
            return {
                totalPoints: info.points_count,
                vectorDimensions: info.config.params.vectors.size,
                memoryUsage: info.memory_usage_bytes,
                indexingStatus: info.status,
                lastUpdate: new Date().toISOString()
            };
        } catch (error) {
            logger.error('Error obteniendo estadísticas:', error);
            return null;
        }
    }
}

module.exports = RetrievalService;