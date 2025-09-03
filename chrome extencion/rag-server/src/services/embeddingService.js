const OpenAI = require('openai');
const { CohereClient } = require('cohere-ai');
const { encoding_for_model } = require('tiktoken');
const logger = require('../utils/logger');
const { cacheEmbedding, getCachedEmbedding } = require('../config/redis');
const crypto = require('crypto');

class EmbeddingService {
    constructor() {
        this.openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY
        });
        
        this.cohere = new CohereClient({
            token: process.env.COHERE_API_KEY
        });
        
        this.defaultModel = process.env.DEFAULT_EMBEDDING_MODEL || 'text-embedding-ada-002';
        this.chunkSize = parseInt(process.env.CHUNK_SIZE) || 1000;
        this.chunkOverlap = parseInt(process.env.CHUNK_OVERLAP) || 200;
        
        // Inicializar tokenizer para OpenAI
        try {
            this.tokenizer = encoding_for_model('text-embedding-ada-002');
        } catch (error) {
            logger.warn('No se pudo inicializar tokenizer, usando conteo aproximado');
            this.tokenizer = null;
        }
    }

    // Función principal para generar embeddings
    async generateEmbedding(text, model = null, useCache = true) {
        try {
            const targetModel = model || this.defaultModel;
            const cleanText = this.preprocessText(text);
            
            // Verificar caché primero
            if (useCache) {
                const cached = await getCachedEmbedding(`${targetModel}:${cleanText}`);
                if (cached) {
                    logger.debug(`Embedding encontrado en caché para modelo ${targetModel}`);
                    return cached;
                }
            }
            
            let embedding;
            let tokenCount = this.countTokens(cleanText);
            
            if (targetModel.includes('text-embedding')) {
                // Usar OpenAI
                embedding = await this.generateOpenAIEmbedding(cleanText, targetModel);
            } else if (targetModel.includes('embed')) {
                // Usar Cohere
                embedding = await this.generateCohereEmbedding(cleanText, targetModel);
            } else {
                throw new Error(`Modelo de embedding no soportado: ${targetModel}`);
            }
            
            // Cachear resultado
            if (useCache) {
                await cacheEmbedding(`${targetModel}:${cleanText}`, embedding, 3600);
            }
            
            return {
                embedding,
                model: targetModel,
                tokenCount,
                dimensions: embedding.length
            };
            
        } catch (error) {
            logger.error('Error generando embedding:', error);
            throw new Error(`Error generando embedding: ${error.message}`);
        }
    }

    // Generar embeddings con OpenAI
    async generateOpenAIEmbedding(text, model = 'text-embedding-ada-002') {
        try {
            const response = await this.openai.embeddings.create({
                model: model,
                input: text,
                encoding_format: 'float'
            });
            
            logger.debug(`Embedding generado con OpenAI ${model}, dimensiones: ${response.data[0].embedding.length}`);
            return response.data[0].embedding;
            
        } catch (error) {
            logger.error('Error con API de OpenAI:', error);
            throw error;
        }
    }

    // Generar embeddings con Cohere
    async generateCohereEmbedding(text, model = 'embed-multilingual-v3.0') {
        try {
            const response = await this.cohere.embed({
                texts: [text],
                model: model,
                input_type: 'search_document',
                truncate: 'END'
            });
            
            logger.debug(`Embedding generado con Cohere ${model}, dimensiones: ${response.embeddings[0].length}`);
            return response.embeddings[0];
            
        } catch (error) {
            logger.error('Error con API de Cohere:', error);
            throw error;
        }
    }

    // Procesar texto para embeddings
    preprocessText(text) {
        return text
            .replace(/\s+/g, ' ')
            .replace(/[^\w\s\-.,!?áéíóúñüÁÉÍÓÚÑÜ]/g, '')
            .trim()
            .toLowerCase();
    }

    // Contar tokens (aproximado si no hay tokenizer)
    countTokens(text) {
        if (this.tokenizer) {
            return this.tokenizer.encode(text).length;
        }
        // Aproximación: ~4 caracteres por token
        return Math.ceil(text.length / 4);
    }

    // Chunking inteligente de texto
    async chunkText(text, maxChunkSize = null, overlap = null) {
        const chunkSize = maxChunkSize || this.chunkSize;
        const chunkOverlap = overlap || this.chunkOverlap;
        
        // Si el texto es más pequeño que el chunk size, devolver como está
        if (text.length <= chunkSize) {
            return [{
                text: text,
                index: 0,
                tokens: this.countTokens(text)
            }];
        }
        
        const chunks = [];
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
        
        let currentChunk = '';
        let chunkIndex = 0;
        
        for (const sentence of sentences) {
            const potentialChunk = currentChunk + (currentChunk ? '. ' : '') + sentence.trim();
            
            if (potentialChunk.length > chunkSize && currentChunk.length > 0) {
                // Crear chunk actual
                chunks.push({
                    text: currentChunk,
                    index: chunkIndex,
                    tokens: this.countTokens(currentChunk)
                });
                
                // Crear overlap para el siguiente chunk
                const words = currentChunk.split(' ');
                const overlapWords = words.slice(-Math.floor(chunkOverlap / 5)); // Aproximado
                currentChunk = overlapWords.join(' ') + '. ' + sentence.trim();
                chunkIndex++;
            } else {
                currentChunk = potentialChunk;
            }
        }
        
        // Agregar último chunk
        if (currentChunk.length > 0) {
            chunks.push({
                text: currentChunk,
                index: chunkIndex,
                tokens: this.countTokens(currentChunk)
            });
        }
        
        logger.info(`Texto dividido en ${chunks.length} chunks`);
        return chunks;
    }

    // Procesar conversación completa
    async processWhatsAppConversation(conversation) {
        try {
            const processedMessages = [];
            
            for (const message of conversation.messages) {
                // Crear texto contextualizado
                const contextualText = this.createContextualText(message, conversation);
                
                // Generar embedding
                const embeddingData = await this.generateEmbedding(contextualText);
                
                processedMessages.push({
                    messageId: message.id,
                    text: contextualText,
                    originalMessage: message.text,
                    timestamp: message.timestamp,
                    sender: message.sender,
                    embedding: embeddingData.embedding,
                    tokenCount: embeddingData.tokenCount,
                    model: embeddingData.model
                });
            }
            
            logger.info(`Procesados ${processedMessages.length} mensajes de conversación`);
            return processedMessages;
            
        } catch (error) {
            logger.error('Error procesando conversación WhatsApp:', error);
            throw error;
        }
    }

    // Crear texto contextual para mejor embedding
    createContextualText(message, conversation) {
        const context = [
            `Conversación WhatsApp con ${conversation.contact.name || conversation.contact.phone}`,
            `Fecha: ${new Date(message.timestamp).toLocaleDateString()}`,
            `Remitente: ${message.sender === 'user' ? conversation.contact.name : 'Asistente'}`,
            `Mensaje: ${message.text}`
        ];
        
        // Agregar contexto previo si existe
        const messageIndex = conversation.messages.findIndex(m => m.id === message.id);
        if (messageIndex > 0) {
            const prevMessage = conversation.messages[messageIndex - 1];
            context.splice(3, 0, `Mensaje previo: ${prevMessage.text.substring(0, 100)}...`);
        }
        
        return context.join('\n');
    }

    // Procesar página web
    async processWebPage(url, content, title) {
        try {
            const chunks = await this.chunkText(content);
            const processedChunks = [];
            
            for (const chunk of chunks) {
                // Crear texto contextualizado para página web
                const contextualText = [
                    `Página web: ${title}`,
                    `URL: ${url}`,
                    `Contenido: ${chunk.text}`
                ].join('\n');
                
                const embeddingData = await this.generateEmbedding(contextualText);
                
                processedChunks.push({
                    chunkId: this.generateChunkId(url, chunk.index),
                    url,
                    title,
                    text: contextualText,
                    originalContent: chunk.text,
                    chunkIndex: chunk.index,
                    embedding: embeddingData.embedding,
                    tokenCount: embeddingData.tokenCount,
                    model: embeddingData.model
                });
            }
            
            logger.info(`Procesada página web en ${processedChunks.length} chunks`);
            return processedChunks;
            
        } catch (error) {
            logger.error('Error procesando página web:', error);
            throw error;
        }
    }

    // Generar ID único para chunk
    generateChunkId(url, index) {
        return crypto
            .createHash('md5')
            .update(`${url}:${index}`)
            .digest('hex');
    }

    // Calcular similitud coseno entre dos vectores
    calculateCosineSimilarity(vectorA, vectorB) {
        if (vectorA.length !== vectorB.length) {
            throw new Error('Los vectores deben tener la misma dimensión');
        }
        
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;
        
        for (let i = 0; i < vectorA.length; i++) {
            dotProduct += vectorA[i] * vectorB[i];
            normA += vectorA[i] * vectorA[i];
            normB += vectorB[i] * vectorB[i];
        }
        
        normA = Math.sqrt(normA);
        normB = Math.sqrt(normB);
        
        if (normA === 0 || normB === 0) {
            return 0;
        }
        
        return dotProduct / (normA * normB);
    }

    // Batch processing para múltiples textos
    async batchGenerateEmbeddings(texts, model = null, batchSize = 10) {
        const results = [];
        
        for (let i = 0; i < texts.length; i += batchSize) {
            const batch = texts.slice(i, i + batchSize);
            const batchPromises = batch.map(text => 
                this.generateEmbedding(text, model).catch(error => {
                    logger.error(`Error en embedding para texto ${i}: ${error.message}`);
                    return null;
                })
            );
            
            const batchResults = await Promise.all(batchPromises);
            results.push(...batchResults);
            
            // Pequeña pausa para evitar rate limiting
            if (i + batchSize < texts.length) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }
        
        logger.info(`Generados ${results.filter(r => r !== null).length} embeddings de ${texts.length} textos`);
        return results;
    }
}

module.exports = EmbeddingService;