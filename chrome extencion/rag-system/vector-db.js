/**
 * Vector Database Implementations
 * Local and cloud-based vector storage solutions
 * 
 * @author Ray Alvarado
 * @version 1.0.0
 */

/**
 * Base Vector Database Interface
 */
class BaseVectorDB {
    constructor(config) {
        this.config = config;
        this.documents = [];
        this.isReady = false;
    }
    
    async initialize() {
        throw new Error('initialize() must be implemented by subclass');
    }
    
    async upsertDocuments(documents) {
        throw new Error('upsertDocuments() must be implemented by subclass');
    }
    
    async similaritySearch(queryEmbedding, topK, filters = {}) {
        throw new Error('similaritySearch() must be implemented by subclass');
    }
    
    async deleteDocuments(ids) {
        throw new Error('deleteDocuments() must be implemented by subclass');
    }
    
    async clear() {
        throw new Error('clear() must be implemented by subclass');
    }
    
    getSize() {
        return this.documents.length;
    }
}

/**
 * Local Vector Database using Chrome Storage and in-memory search
 */
class LocalVectorDB extends BaseVectorDB {
    constructor(config) {
        super(config);
        this.storageKey = 'rag_vector_db';
        this.indexKey = 'rag_vector_index';
        this.maxDocuments = config.maxDocuments || 10000;
        this.initialize();
    }
    
    async initialize() {
        try {
            console.log('🔧 Initializing Local Vector DB...');
            
            // Load existing documents from Chrome storage
            const stored = await this.loadFromStorage();
            this.documents = stored.documents || [];
            
            console.log(`✅ Local Vector DB initialized with ${this.documents.length} documents`);
            this.isReady = true;
            
        } catch (error) {
            console.error('❌ Failed to initialize Local Vector DB:', error);
            throw error;
        }
    }
    
    async upsertDocuments(documents) {
        try {
            console.log(`📝 Upserting ${documents.length} documents...`);
            
            // Remove existing documents with same IDs
            const existingIds = new Set(documents.map(doc => doc.id));
            this.documents = this.documents.filter(doc => !existingIds.has(doc.id));
            
            // Add new documents
            this.documents.push(...documents);
            
            // Enforce document limit (FIFO)
            if (this.documents.length > this.maxDocuments) {
                const excess = this.documents.length - this.maxDocuments;
                this.documents = this.documents.slice(excess);
                console.log(`⚠️ Removed ${excess} old documents to stay within limit`);
            }
            
            // Save to storage
            await this.saveToStorage();
            
            console.log(`✅ Upserted ${documents.length} documents, total: ${this.documents.length}`);
            
        } catch (error) {
            console.error('❌ Error upserting documents:', error);
            throw error;
        }
    }
    
    async similaritySearch(queryEmbedding, topK = 10, filters = {}) {
        try {
            if (!this.isReady) {
                throw new Error('Vector DB not ready');
            }
            
            console.log(`🔍 Searching for ${topK} similar documents...`);
            
            // Filter documents based on metadata
            let filteredDocs = this.documents;
            
            if (filters.url) {
                filteredDocs = filteredDocs.filter(doc => 
                    doc.metadata.url === filters.url
                );
            }
            
            if (filters.domain) {
                filteredDocs = filteredDocs.filter(doc => 
                    doc.metadata.domain === filters.domain
                );
            }
            
            if (filters.timeRange) {
                const { start, end } = filters.timeRange;
                filteredDocs = filteredDocs.filter(doc => 
                    doc.metadata.timestamp >= start && doc.metadata.timestamp <= end
                );
            }
            
            if (filters.contentType) {
                filteredDocs = filteredDocs.filter(doc => 
                    doc.metadata.contentType === filters.contentType
                );
            }
            
            // Calculate similarities
            const similarities = filteredDocs.map(doc => ({
                ...doc,
                similarity: this.cosineSimilarity(queryEmbedding, doc.embedding)
            }));
            
            // Sort by similarity and take top K
            const results = similarities
                .sort((a, b) => b.similarity - a.similarity)
                .slice(0, topK);
            
            console.log(`✅ Found ${results.length} similar documents`);
            return results;
            
        } catch (error) {
            console.error('❌ Error in similarity search:', error);
            throw error;
        }
    }
    
    async deleteDocuments(ids) {
        try {
            const idsSet = new Set(ids);
            const beforeCount = this.documents.length;
            
            this.documents = this.documents.filter(doc => !idsSet.has(doc.id));
            
            await this.saveToStorage();
            
            const deletedCount = beforeCount - this.documents.length;
            console.log(`✅ Deleted ${deletedCount} documents`);
            
        } catch (error) {
            console.error('❌ Error deleting documents:', error);
            throw error;
        }
    }
    
    async clear() {
        try {
            this.documents = [];
            await this.saveToStorage();
            console.log('✅ Vector DB cleared');
        } catch (error) {
            console.error('❌ Error clearing vector DB:', error);
            throw error;
        }
    }
    
    async getDocumentsByUrl(url) {
        return this.documents.filter(doc => doc.metadata.url === url);
    }
    
    async getDocumentsByDomain(domain) {
        return this.documents.filter(doc => doc.metadata.domain === domain);
    }
    
    async getRecentDocuments(limit = 50) {
        return this.documents
            .sort((a, b) => b.metadata.timestamp - a.metadata.timestamp)
            .slice(0, limit);
    }
    
    // Storage methods
    async loadFromStorage() {
        return new Promise((resolve) => {
            if (typeof chrome !== 'undefined' && chrome.storage) {
                chrome.storage.local.get([this.storageKey], (result) => {
                    resolve(result[this.storageKey] || { documents: [] });
                });
            } else {
                // Fallback to localStorage for testing
                const stored = localStorage.getItem(this.storageKey);
                resolve(stored ? JSON.parse(stored) : { documents: [] });
            }
        });
    }
    
    async saveToStorage() {
        return new Promise((resolve, reject) => {
            const data = {
                documents: this.documents,
                lastUpdated: Date.now(),
                version: '1.0.0'
            };
            
            if (typeof chrome !== 'undefined' && chrome.storage) {
                chrome.storage.local.set({ [this.storageKey]: data }, () => {
                    if (chrome.runtime.lastError) {
                        reject(chrome.runtime.lastError);
                    } else {
                        resolve();
                    }
                });
            } else {
                // Fallback to localStorage for testing
                try {
                    localStorage.setItem(this.storageKey, JSON.stringify(data));
                    resolve();
                } catch (error) {
                    reject(error);
                }
            }
        });
    }
    
    // Mathematical utilities
    cosineSimilarity(vecA, vecB) {
        if (!vecA || !vecB || vecA.length !== vecB.length) {
            return 0;
        }
        
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;
        
        for (let i = 0; i < vecA.length; i++) {
            dotProduct += vecA[i] * vecB[i];
            normA += vecA[i] * vecA[i];
            normB += vecB[i] * vecB[i];
        }
        
        if (normA === 0 || normB === 0) {
            return 0;
        }
        
        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    }
    
    // Analytics and maintenance
    getStorageStats() {
        const totalSize = JSON.stringify(this.documents).length;
        const avgDocSize = this.documents.length > 0 ? totalSize / this.documents.length : 0;
        
        return {
            totalDocuments: this.documents.length,
            totalSizeBytes: totalSize,
            avgDocumentSizeBytes: avgDocSize,
            oldestDocument: Math.min(...this.documents.map(d => d.metadata.timestamp)),
            newestDocument: Math.max(...this.documents.map(d => d.metadata.timestamp))
        };
    }
}

/**
 * Pinecone Vector Database Implementation
 */
class PineconeVectorDB extends BaseVectorDB {
    constructor(config, apiKey) {
        super(config);
        this.apiKey = apiKey;
        this.indexName = config.indexName || 'crm-rag-index';
        this.environment = config.environment || 'us-west1-gcp';
        this.baseUrl = `https://${this.indexName}-${this.environment}.svc.pinecone.io`;
    }
    
    async initialize() {
        try {
            console.log('🔧 Initializing Pinecone Vector DB...');
            
            // Check if index exists
            const indexExists = await this.checkIndexExists();
            
            if (!indexExists) {
                await this.createIndex();
            }
            
            this.isReady = true;
            console.log('✅ Pinecone Vector DB initialized');
            
        } catch (error) {
            console.error('❌ Failed to initialize Pinecone Vector DB:', error);
            throw error;
        }
    }
    
    async checkIndexExists() {
        try {
            const response = await fetch(`https://controller.${this.environment}.pinecone.io/databases`, {
                headers: {
                    'Api-Key': this.apiKey
                }
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            return data.includes(this.indexName);
            
        } catch (error) {
            console.error('Error checking index existence:', error);
            return false;
        }
    }
    
    async createIndex() {
        try {
            const response = await fetch(`https://controller.${this.environment}.pinecone.io/databases`, {
                method: 'POST',
                headers: {
                    'Api-Key': this.apiKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: this.indexName,
                    dimension: this.config.dimensions,
                    metric: 'cosine'
                })
            });
            
            if (!response.ok) {
                throw new Error(`Failed to create index: ${response.statusText}`);
            }
            
            console.log(`✅ Created Pinecone index: ${this.indexName}`);
            
        } catch (error) {
            console.error('Error creating Pinecone index:', error);
            throw error;
        }
    }
    
    async upsertDocuments(documents) {
        try {
            const vectors = documents.map(doc => ({
                id: doc.id,
                values: doc.embedding,
                metadata: {
                    content: doc.content,
                    ...doc.metadata
                }
            }));
            
            const response = await fetch(`${this.baseUrl}/vectors/upsert`, {
                method: 'POST',
                headers: {
                    'Api-Key': this.apiKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    vectors: vectors
                })
            });
            
            if (!response.ok) {
                throw new Error(`Upsert failed: ${response.statusText}`);
            }
            
            console.log(`✅ Upserted ${documents.length} documents to Pinecone`);
            
        } catch (error) {
            console.error('Error upserting to Pinecone:', error);
            throw error;
        }
    }
    
    async similaritySearch(queryEmbedding, topK = 10, filters = {}) {
        try {
            const body = {
                vector: queryEmbedding,
                topK: topK,
                includeMetadata: true,
                includeValues: false
            };
            
            if (Object.keys(filters).length > 0) {
                body.filter = this.buildPineconeFilter(filters);
            }
            
            const response = await fetch(`${this.baseUrl}/query`, {
                method: 'POST',
                headers: {
                    'Api-Key': this.apiKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(body)
            });
            
            if (!response.ok) {
                throw new Error(`Query failed: ${response.statusText}`);
            }
            
            const data = await response.json();
            
            return data.matches.map(match => ({
                id: match.id,
                content: match.metadata.content,
                metadata: match.metadata,
                similarity: match.score
            }));
            
        } catch (error) {
            console.error('Error querying Pinecone:', error);
            throw error;
        }
    }
    
    buildPineconeFilter(filters) {
        const filter = {};
        
        if (filters.url) {
            filter.url = { $eq: filters.url };
        }
        
        if (filters.domain) {
            filter.domain = { $eq: filters.domain };
        }
        
        if (filters.timeRange) {
            filter.timestamp = {
                $gte: filters.timeRange.start,
                $lte: filters.timeRange.end
            };
        }
        
        return filter;
    }
    
    async deleteDocuments(ids) {
        try {
            const response = await fetch(`${this.baseUrl}/vectors/delete`, {
                method: 'POST',
                headers: {
                    'Api-Key': this.apiKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    ids: ids
                })
            });
            
            if (!response.ok) {
                throw new Error(`Delete failed: ${response.statusText}`);
            }
            
            console.log(`✅ Deleted ${ids.length} documents from Pinecone`);
            
        } catch (error) {
            console.error('Error deleting from Pinecone:', error);
            throw error;
        }
    }
    
    async clear() {
        try {
            const response = await fetch(`${this.baseUrl}/vectors/delete`, {
                method: 'POST',
                headers: {
                    'Api-Key': this.apiKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    deleteAll: true
                })
            });
            
            if (!response.ok) {
                throw new Error(`Clear failed: ${response.statusText}`);
            }
            
            console.log('✅ Cleared Pinecone index');
            
        } catch (error) {
            console.error('Error clearing Pinecone index:', error);
            throw error;
        }
    }
}

/**
 * Qdrant Vector Database Implementation
 */
class QdrantVectorDB extends BaseVectorDB {
    constructor(config, apiKey) {
        super(config);
        this.apiKey = apiKey;
        this.host = config.host || 'localhost';
        this.port = config.port || 6333;
        this.collectionName = config.collectionName || 'crm_rag_collection';
        this.baseUrl = `https://${this.host}:${this.port}`;
    }
    
    async initialize() {
        try {
            console.log('🔧 Initializing Qdrant Vector DB...');
            
            // Create collection if it doesn't exist
            await this.createCollectionIfNotExists();
            
            this.isReady = true;
            console.log('✅ Qdrant Vector DB initialized');
            
        } catch (error) {
            console.error('❌ Failed to initialize Qdrant Vector DB:', error);
            throw error;
        }
    }
    
    async createCollectionIfNotExists() {
        try {
            // Check if collection exists
            const checkResponse = await fetch(
                `${this.baseUrl}/collections/${this.collectionName}`,
                {
                    headers: this.getHeaders()
                }
            );
            
            if (checkResponse.status === 404) {
                // Create collection
                const createResponse = await fetch(
                    `${this.baseUrl}/collections/${this.collectionName}`,
                    {
                        method: 'PUT',
                        headers: this.getHeaders(),
                        body: JSON.stringify({
                            vectors: {
                                size: this.config.dimensions,
                                distance: 'Cosine'
                            }
                        })
                    }
                );
                
                if (!createResponse.ok) {
                    throw new Error(`Failed to create collection: ${createResponse.statusText}`);
                }
                
                console.log(`✅ Created Qdrant collection: ${this.collectionName}`);
            }
            
        } catch (error) {
            console.error('Error creating Qdrant collection:', error);
            throw error;
        }
    }
    
    getHeaders() {
        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (this.apiKey) {
            headers['Api-Key'] = this.apiKey;
        }
        
        return headers;
    }
    
    async upsertDocuments(documents) {
        try {
            const points = documents.map(doc => ({
                id: doc.id,
                vector: doc.embedding,
                payload: {
                    content: doc.content,
                    ...doc.metadata
                }
            }));
            
            const response = await fetch(
                `${this.baseUrl}/collections/${this.collectionName}/points`,
                {
                    method: 'PUT',
                    headers: this.getHeaders(),
                    body: JSON.stringify({
                        points: points
                    })
                }
            );
            
            if (!response.ok) {
                throw new Error(`Upsert failed: ${response.statusText}`);
            }
            
            console.log(`✅ Upserted ${documents.length} documents to Qdrant`);
            
        } catch (error) {
            console.error('Error upserting to Qdrant:', error);
            throw error;
        }
    }
    
    async similaritySearch(queryEmbedding, topK = 10, filters = {}) {
        try {
            const body = {
                vector: queryEmbedding,
                limit: topK,
                with_payload: true
            };
            
            if (Object.keys(filters).length > 0) {
                body.filter = this.buildQdrantFilter(filters);
            }
            
            const response = await fetch(
                `${this.baseUrl}/collections/${this.collectionName}/points/search`,
                {
                    method: 'POST',
                    headers: this.getHeaders(),
                    body: JSON.stringify(body)
                }
            );
            
            if (!response.ok) {
                throw new Error(`Search failed: ${response.statusText}`);
            }
            
            const data = await response.json();
            
            return data.result.map(point => ({
                id: point.id,
                content: point.payload.content,
                metadata: point.payload,
                similarity: point.score
            }));
            
        } catch (error) {
            console.error('Error searching Qdrant:', error);
            throw error;
        }
    }
    
    buildQdrantFilter(filters) {
        const must = [];
        
        if (filters.url) {
            must.push({
                key: 'url',
                match: { value: filters.url }
            });
        }
        
        if (filters.domain) {
            must.push({
                key: 'domain',
                match: { value: filters.domain }
            });
        }
        
        if (filters.timeRange) {
            must.push({
                key: 'timestamp',
                range: {
                    gte: filters.timeRange.start,
                    lte: filters.timeRange.end
                }
            });
        }
        
        return must.length > 0 ? { must } : undefined;
    }
    
    async deleteDocuments(ids) {
        try {
            const response = await fetch(
                `${this.baseUrl}/collections/${this.collectionName}/points/delete`,
                {
                    method: 'POST',
                    headers: this.getHeaders(),
                    body: JSON.stringify({
                        points: ids
                    })
                }
            );
            
            if (!response.ok) {
                throw new Error(`Delete failed: ${response.statusText}`);
            }
            
            console.log(`✅ Deleted ${ids.length} documents from Qdrant`);
            
        } catch (error) {
            console.error('Error deleting from Qdrant:', error);
            throw error;
        }
    }
    
    async clear() {
        try {
            // Delete the entire collection and recreate it
            await fetch(`${this.baseUrl}/collections/${this.collectionName}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            
            await this.createCollectionIfNotExists();
            
            console.log('✅ Cleared Qdrant collection');
            
        } catch (error) {
            console.error('Error clearing Qdrant collection:', error);
            throw error;
        }
    }
}

// Export classes
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        BaseVectorDB,
        LocalVectorDB,
        PineconeVectorDB,
        QdrantVectorDB
    };
} else {
    window.VectorDB = {
        BaseVectorDB,
        LocalVectorDB,
        PineconeVectorDB,
        QdrantVectorDB
    };
}