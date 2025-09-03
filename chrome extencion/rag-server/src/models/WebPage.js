const mongoose = require('mongoose');

const webPageSchema = new mongoose.Schema({
    url: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    title: {
        type: String,
        required: true,
        index: 'text'
    },
    content: {
        type: String,
        required: true
    },
    cleanContent: {
        type: String,
        required: true,
        index: 'text'
    },
    summary: {
        type: String,
        maxlength: 2000
    },
    metadata: {
        description: String,
        keywords: [String],
        author: String,
        publishedDate: Date,
        language: {
            type: String,
            default: 'es'
        },
        wordCount: {
            type: Number,
            default: 0
        },
        readingTime: {
            type: Number,
            default: 0
        }
    },
    chunks: [{
        id: {
            type: String,
            required: true,
            index: true
        },
        text: {
            type: String,
            required: true
        },
        index: {
            type: Number,
            required: true
        },
        tokens: {
            type: Number,
            default: 0
        },
        embeddingId: {
            type: String,
            index: true
        },
        processed: {
            type: Boolean,
            default: false
        }
    }],
    status: {
        type: String,
        enum: ['pending', 'processing', 'processed', 'error'],
        default: 'pending',
        index: true
    },
    processingError: {
        message: String,
        timestamp: Date,
        retryCount: {
            type: Number,
            default: 0
        }
    },
    analytics: {
        accessCount: {
            type: Number,
            default: 0
        },
        lastAccessed: {
            type: Date,
            default: Date.now
        },
        relevanceScore: {
            type: Number,
            min: 0,
            max: 1,
            default: 0
        }
    },
    tags: [{
        type: String,
        index: true
    }],
    category: {
        type: String,
        index: true
    },
    source: {
        type: String,
        enum: ['manual', 'crawler', 'api', 'extension'],
        default: 'extension'
    },
    lastUpdated: {
        type: Date,
        default: Date.now,
        index: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
        index: true
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Índices compuestos
webPageSchema.index({ status: 1, createdAt: -1 });
webPageSchema.index({ tags: 1, status: 1 });
webPageSchema.index({ category: 1, status: 1 });
webPageSchema.index({ 'analytics.relevanceScore': -1 });
webPageSchema.index({ 'chunks.processed': 1 });

// Índice de texto completo
webPageSchema.index({
    title: 'text',
    cleanContent: 'text',
    summary: 'text',
    'metadata.description': 'text',
    'metadata.keywords': 'text'
});

// Virtuals
webPageSchema.virtual('isProcessed').get(function() {
    return this.status === 'processed';
});

webPageSchema.virtual('totalChunks').get(function() {
    return this.chunks.length;
});

webPageSchema.virtual('processedChunks').get(function() {
    return this.chunks.filter(chunk => chunk.processed).length;
});

webPageSchema.virtual('processingProgress').get(function() {
    if (this.chunks.length === 0) return 0;
    return (this.processedChunks / this.totalChunks) * 100;
});

webPageSchema.virtual('domain').get(function() {
    try {
        return new URL(this.url).hostname;
    } catch (error) {
        return 'unknown';
    }
});

// Middleware pre-save
webPageSchema.pre('save', function(next) {
    // Calcular word count y reading time
    if (this.isModified('cleanContent')) {
        const words = this.cleanContent.split(/\s+/).length;
        this.metadata.wordCount = words;
        this.metadata.readingTime = Math.ceil(words / 200); // 200 palabras por minuto
    }
    
    // Actualizar timestamp
    this.lastUpdated = new Date();
    
    next();
});

// Métodos de instancia
webPageSchema.methods.addChunk = function(chunkData) {
    const chunk = {
        id: chunkData.id,
        text: chunkData.text,
        index: chunkData.index,
        tokens: chunkData.tokens || 0,
        embeddingId: chunkData.embeddingId,
        processed: chunkData.processed || false
    };
    
    this.chunks.push(chunk);
    return chunk;
};

webPageSchema.methods.markChunkProcessed = function(chunkId, embeddingId = null) {
    const chunk = this.chunks.id(chunkId);
    if (chunk) {
        chunk.processed = true;
        if (embeddingId) {
            chunk.embeddingId = embeddingId;
        }
        return this.save();
    }
    return Promise.resolve(this);
};

webPageSchema.methods.updateStatus = function(status, error = null) {
    this.status = status;
    if (error) {
        this.processingError = {
            message: error.message,
            timestamp: new Date(),
            retryCount: (this.processingError?.retryCount || 0) + 1
        };
    } else {
        this.processingError = undefined;
    }
    return this.save();
};

webPageSchema.methods.incrementAccess = function() {
    this.analytics.accessCount += 1;
    this.analytics.lastAccessed = new Date();
    return this.save();
};

webPageSchema.methods.updateRelevanceScore = function(score) {
    this.analytics.relevanceScore = Math.max(0, Math.min(1, score));
    return this.save();
};

webPageSchema.methods.addTag = function(tag) {
    if (!this.tags.includes(tag)) {
        this.tags.push(tag);
        return this.save();
    }
    return Promise.resolve(this);
};

webPageSchema.methods.removeTag = function(tag) {
    this.tags = this.tags.filter(t => t !== tag);
    return this.save();
};

webPageSchema.methods.generateSummary = function(maxLength = 500) {
    const sentences = this.cleanContent.split(/[.!?]+/).filter(s => s.trim().length > 0);
    let summary = '';
    
    for (const sentence of sentences) {
        if ((summary + sentence).length > maxLength) break;
        summary += sentence.trim() + '. ';
    }
    
    this.summary = summary.trim();
    return this.save();
};

// Métodos estáticos
webPageSchema.statics.findByDomain = function(domain) {
    const regex = new RegExp(domain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    return this.find({ url: regex });
};

webPageSchema.statics.findProcessed = function() {
    return this.find({ status: 'processed' }).sort({ lastUpdated: -1 });
};

webPageSchema.statics.findPendingProcessing = function() {
    return this.find({ status: 'pending' }).sort({ createdAt: 1 });
};

webPageSchema.statics.findByCategory = function(category) {
    return this.find({ category }).sort({ 'analytics.relevanceScore': -1 });
};

webPageSchema.statics.findByTags = function(tags) {
    return this.find({ tags: { $in: tags } }).sort({ 'analytics.relevanceScore': -1 });
};

webPageSchema.statics.searchContent = function(query, limit = 10) {
    return this.find(
        { $text: { $search: query } },
        { score: { $meta: 'textScore' } }
    )
    .sort({ score: { $meta: 'textScore' } })
    .limit(limit);
};

webPageSchema.statics.getAnalytics = async function() {
    const pipeline = [
        {
            $group: {
                _id: null,
                totalPages: { $sum: 1 },
                processedPages: {
                    $sum: { $cond: [{ $eq: ['$status', 'processed'] }, 1, 0] }
                },
                totalChunks: { $sum: { $size: '$chunks' } },
                averageWordCount: { $avg: '$metadata.wordCount' },
                averageAccessCount: { $avg: '$analytics.accessCount' }
            }
        }
    ];
    
    const domainPipeline = [
        {
            $group: {
                _id: '$domain',
                count: { $sum: 1 },
                avgRelevance: { $avg: '$analytics.relevanceScore' }
            }
        },
        { $sort: { count: -1 } },
        { $limit: 10 }
    ];
    
    const [generalStats, domainStats] = await Promise.all([
        this.aggregate(pipeline),
        this.aggregate(domainPipeline)
    ]);
    
    return {
        general: generalStats[0] || {
            totalPages: 0,
            processedPages: 0,
            totalChunks: 0,
            averageWordCount: 0,
            averageAccessCount: 0
        },
        topDomains: domainStats
    };
};

webPageSchema.statics.cleanup = async function(daysOld = 30, minAccessCount = 1) {
    const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
    
    const result = await this.deleteMany({
        createdAt: { $lt: cutoffDate },
        'analytics.accessCount': { $lt: minAccessCount }
    });
    
    return result.deletedCount;
};

const WebPage = mongoose.model('WebPage', webPageSchema);

module.exports = WebPage;