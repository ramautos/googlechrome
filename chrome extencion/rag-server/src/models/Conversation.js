const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    id: {
        type: String,
        required: true,
        unique: true
    },
    text: {
        type: String,
        required: true
    },
    sender: {
        type: String,
        required: true,
        enum: ['user', 'assistant', 'system']
    },
    timestamp: {
        type: Date,
        required: true,
        default: Date.now
    },
    messageType: {
        type: String,
        enum: ['text', 'image', 'audio', 'video', 'document', 'location', 'contact'],
        default: 'text'
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    processed: {
        type: Boolean,
        default: false
    },
    embeddingId: {
        type: String,
        index: true
    }
});

const contactSchema = new mongoose.Schema({
    name: String,
    phone: {
        type: String,
        required: true,
        index: true
    },
    email: String,
    company: String,
    tags: [String],
    customFields: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    lastInteraction: {
        type: Date,
        default: Date.now
    }
});

const conversationSchema = new mongoose.Schema({
    id: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    phoneNumber: {
        type: String,
        required: true,
        index: true
    },
    contact: {
        type: contactSchema,
        required: true
    },
    messages: [messageSchema],
    status: {
        type: String,
        enum: ['active', 'closed', 'pending', 'archived'],
        default: 'active',
        index: true
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'urgent'],
        default: 'medium',
        index: true
    },
    assignedAgent: {
        type: String,
        index: true
    },
    tags: [{
        type: String,
        index: true
    }],
    summary: {
        type: String,
        maxlength: 1000
    },
    sentiment: {
        score: {
            type: Number,
            min: -1,
            max: 1
        },
        label: {
            type: String,
            enum: ['positive', 'neutral', 'negative']
        },
        confidence: {
            type: Number,
            min: 0,
            max: 1
        }
    },
    analytics: {
        totalMessages: {
            type: Number,
            default: 0
        },
        userMessages: {
            type: Number,
            default: 0
        },
        assistantMessages: {
            type: Number,
            default: 0
        },
        averageResponseTime: {
            type: Number,
            default: 0
        },
        conversationDuration: {
            type: Number,
            default: 0
        },
        lastActivity: {
            type: Date,
            default: Date.now,
            index: true
        }
    },
    metadata: {
        source: {
            type: String,
            default: 'whatsapp'
        },
        userAgent: String,
        ipAddress: String,
        sessionId: String,
        customData: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        }
    },
    createdAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    updatedAt: {
        type: Date,
        default: Date.now,
        index: true
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Índices compuestos para búsquedas eficientes
conversationSchema.index({ phoneNumber: 1, createdAt: -1 });
conversationSchema.index({ status: 1, priority: -1, updatedAt: -1 });
conversationSchema.index({ tags: 1, status: 1 });
conversationSchema.index({ 'contact.phone': 1 });
conversationSchema.index({ 'analytics.lastActivity': -1 });
conversationSchema.index({ assignedAgent: 1, status: 1 });

// Índice de texto para búsqueda
conversationSchema.index({
    'contact.name': 'text',
    'contact.company': 'text',
    'messages.text': 'text',
    'summary': 'text'
});

// Virtuals
conversationSchema.virtual('isActive').get(function() {
    return this.status === 'active';
});

conversationSchema.virtual('lastMessage').get(function() {
    if (this.messages && this.messages.length > 0) {
        return this.messages[this.messages.length - 1];
    }
    return null;
});

conversationSchema.virtual('conversationAge').get(function() {
    return Date.now() - this.createdAt.getTime();
});

// Middleware pre-save para actualizar analytics
conversationSchema.pre('save', function(next) {
    if (this.isModified('messages')) {
        this.analytics.totalMessages = this.messages.length;
        this.analytics.userMessages = this.messages.filter(m => m.sender === 'user').length;
        this.analytics.assistantMessages = this.messages.filter(m => m.sender === 'assistant').length;
        
        // Calcular duración de conversación
        if (this.messages.length > 1) {
            const first = new Date(this.messages[0].timestamp);
            const last = new Date(this.messages[this.messages.length - 1].timestamp);
            this.analytics.conversationDuration = last.getTime() - first.getTime();
        }
        
        // Actualizar última actividad
        const lastMessage = this.messages[this.messages.length - 1];
        if (lastMessage) {
            this.analytics.lastActivity = lastMessage.timestamp;
        }
    }
    
    this.updatedAt = new Date();
    next();
});

// Métodos de instancia
conversationSchema.methods.addMessage = function(messageData) {
    const message = {
        id: messageData.id || new mongoose.Types.ObjectId().toString(),
        text: messageData.text,
        sender: messageData.sender,
        timestamp: messageData.timestamp || new Date(),
        messageType: messageData.messageType || 'text',
        metadata: messageData.metadata || {}
    };
    
    this.messages.push(message);
    return message;
};

conversationSchema.methods.updateStatus = function(newStatus, assignedAgent = null) {
    this.status = newStatus;
    if (assignedAgent) {
        this.assignedAgent = assignedAgent;
    }
    this.updatedAt = new Date();
    return this.save();
};

conversationSchema.methods.addTag = function(tag) {
    if (!this.tags.includes(tag)) {
        this.tags.push(tag);
        return this.save();
    }
    return Promise.resolve(this);
};

conversationSchema.methods.removeTag = function(tag) {
    this.tags = this.tags.filter(t => t !== tag);
    return this.save();
};

conversationSchema.methods.updateSentiment = function(sentimentData) {
    this.sentiment = {
        score: sentimentData.score,
        label: sentimentData.label,
        confidence: sentimentData.confidence
    };
    return this.save();
};

conversationSchema.methods.generateSummary = function() {
    if (this.messages.length === 0) {
        return 'Conversación sin mensajes';
    }
    
    const userMessages = this.messages
        .filter(m => m.sender === 'user')
        .map(m => m.text)
        .join(' ');
    
    // Resumen básico (se puede mejorar con IA)
    const words = userMessages.split(' ').slice(0, 50);
    return words.join(' ') + (userMessages.split(' ').length > 50 ? '...' : '');
};

// Métodos estáticos
conversationSchema.statics.findByPhone = function(phoneNumber) {
    return this.find({ phoneNumber });
};

conversationSchema.statics.findActiveConversations = function() {
    return this.find({ status: 'active' }).sort({ 'analytics.lastActivity': -1 });
};

conversationSchema.statics.findByAgent = function(agentId) {
    return this.find({ assignedAgent: agentId }).sort({ updatedAt: -1 });
};

conversationSchema.statics.findByDateRange = function(startDate, endDate) {
    return this.find({
        createdAt: {
            $gte: startDate,
            $lte: endDate
        }
    }).sort({ createdAt: -1 });
};

conversationSchema.statics.getAnalytics = async function() {
    const pipeline = [
        {
            $group: {
                _id: null,
                totalConversations: { $sum: 1 },
                activeConversations: {
                    $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
                },
                averageMessages: { $avg: '$analytics.totalMessages' },
                averageDuration: { $avg: '$analytics.conversationDuration' }
            }
        }
    ];
    
    const result = await this.aggregate(pipeline);
    return result[0] || {
        totalConversations: 0,
        activeConversations: 0,
        averageMessages: 0,
        averageDuration: 0
    };
};

const Conversation = mongoose.model('Conversation', conversationSchema);

module.exports = Conversation;