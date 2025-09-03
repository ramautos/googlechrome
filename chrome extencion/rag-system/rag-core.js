/**
 * RAG System Core - Retrieval Augmented Generation
 * Sistema de recuperación de información mejorado con IA generativa
 * 
 * @author Ray Alvarado
 * @version 1.0.0
 */

class RAGSystem {
    constructor(config = {}) {
        this.config = {
            // Vector Database Configuration
            vectorDB: {
                provider: config.vectorDB?.provider || 'local', // 'local', 'pinecone', 'qdrant'
                dimensions: config.vectorDB?.dimensions || 1536, // OpenAI ada-002 embeddings
                maxResults: config.vectorDB?.maxResults || 10,
                similarityThreshold: config.vectorDB?.similarityThreshold || 0.7
            },
            
            // Embedding Configuration
            embeddings: {
                provider: config.embeddings?.provider || 'openai', // 'openai', 'anthropic', 'local'
                model: config.embeddings?.model || 'text-embedding-ada-002',
                batchSize: config.embeddings?.batchSize || 50,
                maxTokens: config.embeddings?.maxTokens || 8192
            },
            
            // LLM Configuration
            llm: {
                provider: config.llm?.provider || 'anthropic',
                model: config.llm?.model || 'claude-3-sonnet-20240229',
                maxTokens: config.llm?.maxTokens || 4096,
                temperature: config.llm?.temperature || 0.7
            },
            
            // Document Processing
            processing: {
                chunkSize: config.processing?.chunkSize || 1000,
                chunkOverlap: config.processing?.chunkOverlap || 200,
                maxDocumentSize: config.processing?.maxDocumentSize || 1000000, // 1MB
                supportedFormats: config.processing?.supportedFormats || ['text', 'html', 'markdown', 'json']
            },
            
            // Memory Configuration
            memory: {
                conversationWindow: config.memory?.conversationWindow || 10,
                maxMemorySize: config.memory?.maxMemorySize || 50000,
                persistenceStrategy: config.memory?.persistenceStrategy || 'chrome-storage'
            },
            
            // API Keys
            apiKeys: {
                openai: config.apiKeys?.openai || process.env.OPENAI_API_KEY,
                anthropic: config.apiKeys?.anthropic || process.env.ANTHROPIC_API_KEY,
                pinecone: config.apiKeys?.pinecone || process.env.PINECONE_API_KEY,
                qdrant: config.apiKeys?.qdrant || process.env.QDRANT_API_KEY
            }
        };
        
        // Initialize components
        this.vectorDB = null;
        this.embeddingService = null;
        this.llmService = null;
        this.documentProcessor = null;
        this.memoryManager = null;
        this.isInitialized = false;
        
        // Performance metrics
        this.metrics = {
            queries: 0,
            embeddings: 0,
            retrievals: 0,
            generations: 0,
            avgResponseTime: 0,
            lastUpdated: Date.now()
        };
    }
    
    /**
     * Initialize the RAG system
     */
    async initialize() {
        try {
            console.log('🚀 Initializing RAG System...');
            
            // Initialize Vector Database
            this.vectorDB = await this.initVectorDB();
            
            // Initialize Embedding Service
            this.embeddingService = await this.initEmbeddingService();
            
            // Initialize LLM Service
            this.llmService = await this.initLLMService();
            
            // Initialize Document Processor
            this.documentProcessor = new DocumentProcessor(this.config.processing);
            
            // Initialize Memory Manager
            this.memoryManager = new ConversationalMemory(this.config.memory);
            
            this.isInitialized = true;
            console.log('✅ RAG System initialized successfully');
            
            return true;
        } catch (error) {
            console.error('❌ Failed to initialize RAG System:', error);
            throw new Error(`RAG System initialization failed: ${error.message}`);
        }
    }
    
    /**
     * Initialize Vector Database based on configuration
     */
    async initVectorDB() {
        switch (this.config.vectorDB.provider) {
            case 'local':
                return new LocalVectorDB(this.config.vectorDB);
            case 'pinecone':
                return new PineconeVectorDB(this.config.vectorDB, this.config.apiKeys.pinecone);
            case 'qdrant':
                return new QdrantVectorDB(this.config.vectorDB, this.config.apiKeys.qdrant);
            default:
                throw new Error(`Unsupported vector DB provider: ${this.config.vectorDB.provider}`);
        }
    }
    
    /**
     * Initialize Embedding Service
     */
    async initEmbeddingService() {
        switch (this.config.embeddings.provider) {
            case 'openai':
                return new OpenAIEmbeddings(this.config.embeddings, this.config.apiKeys.openai);
            case 'anthropic':
                return new AnthropicEmbeddings(this.config.embeddings, this.config.apiKeys.anthropic);
            case 'local':
                return new LocalEmbeddings(this.config.embeddings);
            default:
                throw new Error(`Unsupported embedding provider: ${this.config.embeddings.provider}`);
        }
    }
    
    /**
     * Initialize LLM Service
     */
    async initLLMService() {
        switch (this.config.llm.provider) {
            case 'anthropic':
                return new AnthropicLLM(this.config.llm, this.config.apiKeys.anthropic);
            case 'openai':
                return new OpenAILLM(this.config.llm, this.config.apiKeys.openai);
            default:
                throw new Error(`Unsupported LLM provider: ${this.config.llm.provider}`);
        }
    }
    
    /**
     * Index web page content for retrieval
     * @param {Object} pageData - Page data from content script
     */
    async indexPageContent(pageData) {
        if (!this.isInitialized) {
            throw new Error('RAG System not initialized');
        }
        
        try {
            console.log('📄 Indexing page content:', pageData.url);
            
            // Extract and process content
            const processedContent = await this.documentProcessor.processWebPage(pageData);
            
            // Generate embeddings for content chunks
            const embeddings = await this.embeddingService.embedDocuments(processedContent.chunks);
            
            // Store in vector database with metadata
            const documents = processedContent.chunks.map((chunk, index) => ({
                id: `${pageData.url}_${index}_${Date.now()}`,
                content: chunk.text,
                embedding: embeddings[index],
                metadata: {
                    url: pageData.url,
                    title: pageData.title,
                    timestamp: Date.now(),
                    chunkIndex: index,
                    contentType: chunk.type,
                    wordCount: chunk.wordCount,
                    domain: this.extractDomain(pageData.url)
                }
            }));
            
            await this.vectorDB.upsertDocuments(documents);
            
            // Update user context
            await this.memoryManager.updateUserContext(pageData.url, processedContent.summary);
            
            this.metrics.embeddings += embeddings.length;
            console.log(`✅ Indexed ${documents.length} chunks from ${pageData.url}`);
            
            return {
                success: true,
                documentsIndexed: documents.length,
                contentSummary: processedContent.summary
            };
            
        } catch (error) {
            console.error('❌ Error indexing page content:', error);
            throw error;
        }
    }
    
    /**
     * Retrieve relevant context and generate response
     * @param {string} query - User query
     * @param {Object} context - Additional context
     */
    async generateResponse(query, context = {}) {
        if (!this.isInitialized) {
            throw new Error('RAG System not initialized');
        }
        
        const startTime = Date.now();
        
        try {
            console.log('🤔 Generating response for query:', query);
            
            // Get conversational memory
            const conversationHistory = await this.memoryManager.getRecentConversation();
            
            // Generate query embedding
            const queryEmbedding = await this.embeddingService.embedQuery(query);
            
            // Retrieve relevant documents
            const retrievedDocs = await this.vectorDB.similaritySearch(
                queryEmbedding,
                this.config.vectorDB.maxResults,
                {
                    url: context.url,
                    domain: context.domain,
                    timeRange: context.timeRange
                }
            );
            
            // Filter by similarity threshold
            const relevantDocs = retrievedDocs.filter(
                doc => doc.similarity >= this.config.vectorDB.similarityThreshold
            );
            
            // Prepare context for LLM
            const retrievalContext = this.formatRetrievalContext(relevantDocs);
            const memoryContext = this.formatMemoryContext(conversationHistory);
            
            // Generate response using LLM
            const response = await this.llmService.generateResponse({
                query,
                retrievalContext,
                memoryContext,
                userContext: context,
                systemPrompt: this.buildSystemPrompt(context)
            });
            
            // Update conversational memory
            await this.memoryManager.addInteraction({
                query,
                response: response.content,
                context: retrievalContext,
                timestamp: Date.now(),
                metadata: {
                    retrievedDocs: relevantDocs.length,
                    tokensUsed: response.tokensUsed
                }
            });
            
            // Update metrics
            this.updateMetrics(startTime);
            
            return {
                success: true,
                response: response.content,
                sources: relevantDocs.map(doc => ({
                    url: doc.metadata.url,
                    title: doc.metadata.title,
                    similarity: doc.similarity,
                    excerpt: this.truncateText(doc.content, 150)
                })),
                metadata: {
                    retrievedDocs: relevantDocs.length,
                    tokensUsed: response.tokensUsed,
                    responseTime: Date.now() - startTime
                }
            };
            
        } catch (error) {
            console.error('❌ Error generating response:', error);
            throw error;
        }
    }
    
    /**
     * Search for similar content
     * @param {string} query - Search query
     * @param {Object} filters - Search filters
     */
    async semanticSearch(query, filters = {}) {
        if (!this.isInitialized) {
            throw new Error('RAG System not initialized');
        }
        
        try {
            const queryEmbedding = await this.embeddingService.embedQuery(query);
            const results = await this.vectorDB.similaritySearch(
                queryEmbedding,
                filters.limit || 20,
                filters
            );
            
            this.metrics.retrievals++;
            
            return {
                success: true,
                results: results.map(doc => ({
                    content: doc.content,
                    metadata: doc.metadata,
                    similarity: doc.similarity
                })),
                totalResults: results.length
            };
            
        } catch (error) {
            console.error('❌ Error in semantic search:', error);
            throw error;
        }
    }
    
    /**
     * Update user preferences and personalization
     * @param {Object} preferences - User preferences
     */
    async updateUserPreferences(preferences) {
        try {
            await this.memoryManager.updateUserPreferences(preferences);
            console.log('✅ User preferences updated');
        } catch (error) {
            console.error('❌ Error updating user preferences:', error);
            throw error;
        }
    }
    
    /**
     * Get system metrics and statistics
     */
    getMetrics() {
        return {
            ...this.metrics,
            vectorDBSize: this.vectorDB?.getSize() || 0,
            memorySize: this.memoryManager?.getSize() || 0,
            uptime: Date.now() - this.metrics.lastUpdated
        };
    }
    
    /**
     * Clear system data (for privacy compliance)
     * @param {Object} options - Clear options
     */
    async clearData(options = {}) {
        try {
            if (options.vectorDB !== false) {
                await this.vectorDB.clear();
            }
            
            if (options.memory !== false) {
                await this.memoryManager.clear();
            }
            
            // Reset metrics
            this.metrics = {
                queries: 0,
                embeddings: 0,
                retrievals: 0,
                generations: 0,
                avgResponseTime: 0,
                lastUpdated: Date.now()
            };
            
            console.log('✅ RAG System data cleared');
        } catch (error) {
            console.error('❌ Error clearing data:', error);
            throw error;
        }
    }
    
    // Helper methods
    formatRetrievalContext(docs) {
        return docs.map(doc => 
            `[${doc.metadata.title}]\n${doc.content}\n(Source: ${doc.metadata.url})\n`
        ).join('\n---\n');
    }
    
    formatMemoryContext(history) {
        return history.map(interaction => 
            `User: ${interaction.query}\nAssistant: ${interaction.response}\n`
        ).join('\n---\n');
    }
    
    buildSystemPrompt(context) {
        return `You are an AI assistant integrated into a CRM system. Your role is to help analyze web content, conversations, and provide insights based on the retrieved information.
        
        Current context:
        - URL: ${context.url || 'Unknown'}
        - Domain: ${context.domain || 'Unknown'}
        - User preferences: Analyze and summarize web content for CRM insights
        
        Instructions:
        1. Use the retrieved context to provide accurate and relevant responses
        2. Cite sources when providing information
        3. Focus on CRM-relevant insights like lead qualification, contact information, business opportunities
        4. Be concise but comprehensive
        5. If information is insufficient, clearly state what additional context would be helpful
        
        Always prioritize accuracy and relevance to CRM workflows.`;
    }
    
    extractDomain(url) {
        try {
            return new URL(url).hostname;
        } catch {
            return 'unknown';
        }
    }
    
    truncateText(text, maxLength) {
        return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
    }
    
    updateMetrics(startTime) {
        this.metrics.queries++;
        this.metrics.generations++;
        
        const responseTime = Date.now() - startTime;
        this.metrics.avgResponseTime = 
            (this.metrics.avgResponseTime * (this.metrics.queries - 1) + responseTime) / this.metrics.queries;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = RAGSystem;
} else {
    window.RAGSystem = RAGSystem;
}