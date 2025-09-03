/**
 * Embedding Services
 * Multiple providers for text embeddings generation
 * 
 * @author Ray Alvarado
 * @version 1.0.0
 */

/**
 * Base Embedding Service Interface
 */
class BaseEmbeddingService {
    constructor(config, apiKey) {
        this.config = config;
        this.apiKey = apiKey;
        this.requestCount = 0;
        this.tokenUsage = 0;
    }
    
    async embedQuery(text) {
        throw new Error('embedQuery() must be implemented by subclass');
    }
    
    async embedDocuments(documents) {
        throw new Error('embedDocuments() must be implemented by subclass');
    }
    
    getUsageStats() {
        return {
            requests: this.requestCount,
            tokens: this.tokenUsage,
            avgTokensPerRequest: this.requestCount > 0 ? this.tokenUsage / this.requestCount : 0
        };
    }
    
    // Utility methods
    preprocessText(text) {
        if (!text || typeof text !== 'string') {
            return '';
        }
        
        // Clean and normalize text
        return text
            .trim()
            .replace(/\s+/g, ' ') // Normalize whitespace
            .replace(/[^\w\s\-.,!?;:()\[\]]/g, '') // Remove special characters
            .substring(0, this.config.maxTokens * 4); // Rough token limit
    }
    
    chunkText(text, maxChunkSize = 1000) {
        if (!text || text.length <= maxChunkSize) {
            return [text];
        }
        
        const chunks = [];
        let currentChunk = '';
        
        const sentences = text.split(/[.!?]+/);
        
        for (const sentence of sentences) {
            if (currentChunk.length + sentence.length > maxChunkSize && currentChunk.length > 0) {
                chunks.push(currentChunk.trim());
                currentChunk = sentence;
            } else {
                currentChunk += sentence + '.';
            }
        }
        
        if (currentChunk.trim()) {
            chunks.push(currentChunk.trim());
        }
        
        return chunks;
    }
}

/**
 * OpenAI Embeddings Service
 */
class OpenAIEmbeddings extends BaseEmbeddingService {
    constructor(config, apiKey) {
        super(config, apiKey);
        this.model = config.model || 'text-embedding-ada-002';
        this.baseUrl = 'https://api.openai.com/v1/embeddings';
        this.dimensions = config.dimensions || 1536;
        this.maxBatchSize = config.batchSize || 50;
    }
    
    async embedQuery(text) {
        try {
            const cleanText = this.preprocessText(text);
            
            if (!cleanText) {
                throw new Error('Empty or invalid text provided');
            }
            
            const response = await this.makeRequest([cleanText]);
            return response.data[0].embedding;
            
        } catch (error) {
            console.error('❌ OpenAI embedding error:', error);
            throw error;
        }
    }
    
    async embedDocuments(documents) {
        try {
            if (!documents || documents.length === 0) {
                return [];
            }
            
            console.log(`🔤 Generating embeddings for ${documents.length} documents...`);
            
            // Extract text from documents
            const texts = documents.map(doc => 
                typeof doc === 'string' ? doc : doc.text || doc.content || ''
            ).map(text => this.preprocessText(text));
            
            // Process in batches
            const embeddings = [];
            
            for (let i = 0; i < texts.length; i += this.maxBatchSize) {
                const batch = texts.slice(i, i + this.maxBatchSize);
                console.log(`Processing batch ${Math.floor(i / this.maxBatchSize) + 1}/${Math.ceil(texts.length / this.maxBatchSize)}`);
                
                const response = await this.makeRequest(batch);
                embeddings.push(...response.data.map(item => item.embedding));
                
                // Rate limiting
                if (i + this.maxBatchSize < texts.length) {
                    await this.delay(100);
                }
            }
            
            console.log(`✅ Generated ${embeddings.length} embeddings`);
            return embeddings;
            
        } catch (error) {
            console.error('❌ OpenAI embeddings error:', error);
            throw error;
        }
    }
    
    async makeRequest(texts) {
        try {
            if (!this.apiKey) {
                throw new Error('OpenAI API key not configured');
            }
            
            const response = await fetch(this.baseUrl, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: this.model,
                    input: texts,
                    encoding_format: 'float'
                })
            });
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(`OpenAI API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
            }
            
            const data = await response.json();
            
            // Update usage stats
            this.requestCount++;
            this.tokenUsage += data.usage?.total_tokens || 0;
            
            return data;
            
        } catch (error) {
            throw new Error(`OpenAI request failed: ${error.message}`);
        }
    }
    
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

/**
 * Anthropic Embeddings Service (using voyage model via API)
 */
class AnthropicEmbeddings extends BaseEmbeddingService {
    constructor(config, apiKey) {
        super(config, apiKey);
        this.model = config.model || 'voyage-large-2';
        this.baseUrl = 'https://api.voyageai.com/v1/embeddings';
        this.dimensions = config.dimensions || 1536;
        this.maxBatchSize = config.batchSize || 128;
    }
    
    async embedQuery(text) {
        try {
            const cleanText = this.preprocessText(text);
            
            if (!cleanText) {
                throw new Error('Empty or invalid text provided');
            }
            
            const response = await this.makeRequest([cleanText]);
            return response.data[0].embedding;
            
        } catch (error) {
            console.error('❌ Voyage embedding error:', error);
            throw error;
        }
    }
    
    async embedDocuments(documents) {
        try {
            if (!documents || documents.length === 0) {
                return [];
            }
            
            console.log(`🔤 Generating Voyage embeddings for ${documents.length} documents...`);
            
            // Extract text from documents
            const texts = documents.map(doc => 
                typeof doc === 'string' ? doc : doc.text || doc.content || ''
            ).map(text => this.preprocessText(text));
            
            // Process in batches
            const embeddings = [];
            
            for (let i = 0; i < texts.length; i += this.maxBatchSize) {
                const batch = texts.slice(i, i + this.maxBatchSize);
                console.log(`Processing batch ${Math.floor(i / this.maxBatchSize) + 1}/${Math.ceil(texts.length / this.maxBatchSize)}`);
                
                const response = await this.makeRequest(batch);
                embeddings.push(...response.data.map(item => item.embedding));
                
                // Rate limiting
                if (i + this.maxBatchSize < texts.length) {
                    await this.delay(200);
                }
            }
            
            console.log(`✅ Generated ${embeddings.length} Voyage embeddings`);
            return embeddings;
            
        } catch (error) {
            console.error('❌ Voyage embeddings error:', error);
            throw error;
        }
    }
    
    async makeRequest(texts) {
        try {
            if (!this.apiKey) {
                throw new Error('Voyage API key not configured');
            }
            
            const response = await fetch(this.baseUrl, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: this.model,
                    input: texts,
                    input_type: 'document'
                })
            });
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(`Voyage API error: ${response.status} - ${errorData.message || response.statusText}`);
            }
            
            const data = await response.json();
            
            // Update usage stats
            this.requestCount++;
            this.tokenUsage += data.usage?.total_tokens || texts.reduce((sum, text) => sum + text.length / 4, 0);
            
            return data;
            
        } catch (error) {
            throw new Error(`Voyage request failed: ${error.message}`);
        }
    }
    
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

/**
 * Local Embeddings Service (using TensorFlow.js)
 * Fallback for when API keys are not available
 */
class LocalEmbeddings extends BaseEmbeddingService {
    constructor(config) {
        super(config, null);
        this.modelUrl = config.modelUrl || 'https://tfhub.dev/google/universal-sentence-encoder/4';
        this.model = null;
        this.dimensions = config.dimensions || 512;
        this.isModelLoaded = false;
    }
    
    async loadModel() {
        try {
            if (this.isModelLoaded) return;
            
            console.log('📦 Loading Universal Sentence Encoder model...');
            
            // Check if TensorFlow.js is available
            if (typeof tf === 'undefined') {
                throw new Error('TensorFlow.js not loaded. Please include the TensorFlow.js library.');
            }
            
            this.model = await tf.loadLayersModel(this.modelUrl);
            this.isModelLoaded = true;
            
            console.log('✅ Universal Sentence Encoder model loaded');
            
        } catch (error) {
            console.error('❌ Error loading embedding model:', error);
            throw new Error(`Failed to load local embedding model: ${error.message}`);
        }
    }
    
    async embedQuery(text) {
        try {
            await this.loadModel();
            
            const cleanText = this.preprocessText(text);
            if (!cleanText) {
                throw new Error('Empty or invalid text provided');
            }
            
            const embeddings = await this.embed([cleanText]);
            return embeddings[0];
            
        } catch (error) {
            console.error('❌ Local embedding error:', error);
            throw error;
        }
    }
    
    async embedDocuments(documents) {
        try {
            await this.loadModel();
            
            if (!documents || documents.length === 0) {
                return [];
            }
            
            console.log(`🔤 Generating local embeddings for ${documents.length} documents...`);
            
            // Extract text from documents
            const texts = documents.map(doc => 
                typeof doc === 'string' ? doc : doc.text || doc.content || ''
            ).map(text => this.preprocessText(text));
            
            const embeddings = await this.embed(texts);
            
            console.log(`✅ Generated ${embeddings.length} local embeddings`);
            return embeddings;
            
        } catch (error) {
            console.error('❌ Local embeddings error:', error);
            throw error;
        }
    }
    
    async embed(texts) {
        try {
            if (!this.model) {
                throw new Error('Model not loaded');
            }
            
            // Create tensor from texts
            const embeddings = await this.model.embed(texts);
            
            // Convert to JavaScript arrays
            const embeddingsArray = await embeddings.array();
            
            // Clean up tensor
            embeddings.dispose();
            
            // Update usage stats
            this.requestCount++;
            this.tokenUsage += texts.reduce((sum, text) => sum + text.length / 4, 0);
            
            return embeddingsArray;
            
        } catch (error) {
            throw new Error(`Local embedding failed: ${error.message}`);
        }
    }
    
    // Fallback simple embedding using word frequency
    async simpleEmbed(texts) {
        console.log('⚠️ Using simple fallback embedding method');
        
        const vocabulary = this.buildVocabulary(texts);
        const embeddings = [];
        
        for (const text of texts) {
            const embedding = this.textToVector(text, vocabulary);
            embeddings.push(embedding);
        }
        
        return embeddings;
    }
    
    buildVocabulary(texts) {
        const wordCounts = {};
        
        for (const text of texts) {
            const words = text.toLowerCase().match(/\b\w+\b/g) || [];
            for (const word of words) {
                wordCounts[word] = (wordCounts[word] || 0) + 1;
            }
        }
        
        // Take top 512 most frequent words
        return Object.entries(wordCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 512)
            .map(([word]) => word);
    }
    
    textToVector(text, vocabulary) {
        const words = text.toLowerCase().match(/\b\w+\b/g) || [];
        const wordCounts = {};
        
        for (const word of words) {
            wordCounts[word] = (wordCounts[word] || 0) + 1;
        }
        
        // Create vector based on vocabulary
        const vector = new Array(vocabulary.length).fill(0);
        
        for (let i = 0; i < vocabulary.length; i++) {
            const word = vocabulary[i];
            vector[i] = wordCounts[word] || 0;
        }
        
        // Normalize vector
        const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
        if (magnitude > 0) {
            for (let i = 0; i < vector.length; i++) {
                vector[i] /= magnitude;
            }
        }
        
        return vector;
    }
}

/**
 * Embedding Cache for performance optimization
 */
class EmbeddingCache {
    constructor(maxSize = 1000) {
        this.cache = new Map();
        this.maxSize = maxSize;
        this.hits = 0;
        this.misses = 0;
    }
    
    get(text) {
        const key = this.hashText(text);
        if (this.cache.has(key)) {
            this.hits++;
            // Move to end (LRU)
            const value = this.cache.get(key);
            this.cache.delete(key);
            this.cache.set(key, value);
            return value;
        }
        this.misses++;
        return null;
    }
    
    set(text, embedding) {
        const key = this.hashText(text);
        
        // Remove oldest entry if at max size
        if (this.cache.size >= this.maxSize) {
            const firstKey = this.cache.keys().next().value;
            this.cache.delete(firstKey);
        }
        
        this.cache.set(key, {
            embedding,
            timestamp: Date.now()
        });
    }
    
    hashText(text) {
        // Simple hash function
        let hash = 0;
        for (let i = 0; i < text.length; i++) {
            const char = text.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return hash.toString(36);
    }
    
    getStats() {
        return {
            size: this.cache.size,
            hits: this.hits,
            misses: this.misses,
            hitRate: this.hits + this.misses > 0 ? this.hits / (this.hits + this.misses) : 0
        };
    }
    
    clear() {
        this.cache.clear();
        this.hits = 0;
        this.misses = 0;
    }
}

// Export classes
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        BaseEmbeddingService,
        OpenAIEmbeddings,
        AnthropicEmbeddings,
        LocalEmbeddings,
        EmbeddingCache
    };
} else {
    window.EmbeddingServices = {
        BaseEmbeddingService,
        OpenAIEmbeddings,
        AnthropicEmbeddings,
        LocalEmbeddings,
        EmbeddingCache
    };
}