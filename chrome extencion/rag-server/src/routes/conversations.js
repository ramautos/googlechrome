const express = require('express');
const router = express.Router();
const Conversation = require('../models/Conversation');
const EmbeddingService = require('../services/embeddingService');
const GenerationService = require('../services/generationService');
const { upsertPoints, deletePoints } = require('../config/qdrant');
const logger = require('../utils/logger');
const { trackAPIUsage } = require('../config/redis');
const { v4: uuidv4 } = require('uuid');

const embeddingService = new EmbeddingService();
const generationService = new GenerationService();

// GET /api/v1/conversations - Listar conversaciones
router.get('/', async (req, res) => {
    try {
        await trackAPIUsage('conversations.list', req.user?.id);
        
        const {
            page = 1,
            limit = 20,
            status,
            assignedAgent,
            priority,
            tags,
            search,
            sortBy = 'updatedAt',
            sortOrder = 'desc'
        } = req.query;

        // Construir filtros
        const filters = {};
        if (status) filters.status = status;
        if (assignedAgent) filters.assignedAgent = assignedAgent;
        if (priority) filters.priority = priority;
        if (tags) filters.tags = { $in: tags.split(',') };
        if (search) {
            filters.$or = [
                { 'contact.name': new RegExp(search, 'i') },
                { 'contact.phone': new RegExp(search, 'i') },
                { 'messages.text': new RegExp(search, 'i') }
            ];
        }

        // Construir ordenamiento
        const sort = {};
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

        // Ejecutar consulta con paginación
        const skip = (page - 1) * limit;
        const [conversations, total] = await Promise.all([
            Conversation.find(filters)
                .sort(sort)
                .skip(skip)
                .limit(parseInt(limit))
                .select('-messages.metadata -metadata.customData'),
            Conversation.countDocuments(filters)
        ]);

        res.json({
            success: true,
            data: {
                conversations,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            }
        });

    } catch (error) {
        logger.error('Error listando conversaciones:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
});

// GET /api/v1/conversations/:id - Obtener conversación específica
router.get('/:id', async (req, res) => {
    try {
        await trackAPIUsage('conversations.get', req.user?.id);
        
        const conversation = await Conversation.findOne({ id: req.params.id });
        
        if (!conversation) {
            return res.status(404).json({
                success: false,
                error: 'Conversación no encontrada'
            });
        }

        res.json({
            success: true,
            data: conversation
        });

    } catch (error) {
        logger.error('Error obteniendo conversación:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
});

// POST /api/v1/conversations - Crear nueva conversación
router.post('/', async (req, res) => {
    try {
        await trackAPIUsage('conversations.create', req.user?.id);
        
        const {
            phoneNumber,
            contact,
            messages = [],
            assignedAgent,
            tags = [],
            priority = 'medium'
        } = req.body;

        // Validación básica
        if (!phoneNumber || !contact) {
            return res.status(400).json({
                success: false,
                error: 'phoneNumber y contact son requeridos'
            });
        }

        // Verificar si ya existe una conversación activa
        const existing = await Conversation.findOne({
            phoneNumber,
            status: 'active'
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                error: 'Ya existe una conversación activa para este número',
                data: { conversationId: existing.id }
            });
        }

        // Crear nueva conversación
        const conversation = new Conversation({
            id: uuidv4(),
            phoneNumber,
            contact,
            assignedAgent,
            tags,
            priority,
            status: 'active'
        });

        // Agregar mensajes si se proporcionan
        messages.forEach(msg => {
            conversation.addMessage({
                ...msg,
                id: msg.id || uuidv4()
            });
        });

        await conversation.save();

        // Procesar mensajes para embeddings (asíncrono)
        if (messages.length > 0) {
            processConversationEmbeddings(conversation).catch(error => {
                logger.error('Error procesando embeddings para nueva conversación:', error);
            });
        }

        res.status(201).json({
            success: true,
            data: conversation,
            message: 'Conversación creada exitosamente'
        });

    } catch (error) {
        logger.error('Error creando conversación:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
});

// PUT /api/v1/conversations/:id - Actualizar conversación
router.put('/:id', async (req, res) => {
    try {
        await trackAPIUsage('conversations.update', req.user?.id);
        
        const conversation = await Conversation.findOne({ id: req.params.id });
        
        if (!conversation) {
            return res.status(404).json({
                success: false,
                error: 'Conversación no encontrada'
            });
        }

        // Campos actualizables
        const updateFields = [
            'status', 'assignedAgent', 'priority', 'tags', 'summary'
        ];

        updateFields.forEach(field => {
            if (req.body[field] !== undefined) {
                conversation[field] = req.body[field];
            }
        });

        // Actualizar información de contacto
        if (req.body.contact) {
            Object.assign(conversation.contact, req.body.contact);
        }

        await conversation.save();

        res.json({
            success: true,
            data: conversation,
            message: 'Conversación actualizada exitosamente'
        });

    } catch (error) {
        logger.error('Error actualizando conversación:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
});

// POST /api/v1/conversations/:id/messages - Agregar mensaje
router.post('/:id/messages', async (req, res) => {
    try {
        await trackAPIUsage('conversations.addMessage', req.user?.id);
        
        const conversation = await Conversation.findOne({ id: req.params.id });
        
        if (!conversation) {
            return res.status(404).json({
                success: false,
                error: 'Conversación no encontrada'
            });
        }

        const { text, sender, messageType = 'text', metadata = {} } = req.body;
        
        if (!text || !sender) {
            return res.status(400).json({
                success: false,
                error: 'text y sender son requeridos'
            });
        }

        // Agregar mensaje
        const message = conversation.addMessage({
            id: uuidv4(),
            text,
            sender,
            messageType,
            metadata,
            timestamp: new Date()
        });

        await conversation.save();

        // Procesar embedding del mensaje (asíncrono)
        processMessageEmbedding(conversation, message).catch(error => {
            logger.error('Error procesando embedding del mensaje:', error);
        });

        res.status(201).json({
            success: true,
            data: {
                conversation,
                message
            },
            message: 'Mensaje agregado exitosamente'
        });

    } catch (error) {
        logger.error('Error agregando mensaje:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
});

// POST /api/v1/conversations/:id/summary - Generar resumen
router.post('/:id/summary', async (req, res) => {
    try {
        await trackAPIUsage('conversations.generateSummary', req.user?.id);
        
        const conversation = await Conversation.findOne({ id: req.params.id });
        
        if (!conversation) {
            return res.status(404).json({
                success: false,
                error: 'Conversación no encontrada'
            });
        }

        const { model, maxLength, language = 'es' } = req.body;

        const summaryResult = await generationService.generateConversationSummary(
            conversation,
            { model, maxLength, language }
        );

        // Actualizar conversación con el resumen
        if (summaryResult.success) {
            conversation.summary = summaryResult.summary;
            await conversation.save();
        }

        res.json({
            success: summaryResult.success,
            data: {
                summary: summaryResult.summary,
                model: summaryResult.model,
                processingTime: summaryResult.processingTime
            },
            ...(summaryResult.error && { error: summaryResult.error })
        });

    } catch (error) {
        logger.error('Error generando resumen:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
});

// POST /api/v1/conversations/:id/suggestions - Generar sugerencias de respuesta
router.post('/:id/suggestions', async (req, res) => {
    try {
        await trackAPIUsage('conversations.generateSuggestions', req.user?.id);
        
        const conversation = await Conversation.findOne({ id: req.params.id });
        
        if (!conversation) {
            return res.status(404).json({
                success: false,
                error: 'Conversación no encontrada'
            });
        }

        if (conversation.messages.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'No hay mensajes para generar sugerencias'
            });
        }

        const lastMessage = conversation.lastMessage;
        if (!lastMessage || lastMessage.sender !== 'user') {
            return res.status(400).json({
                success: false,
                error: 'El último mensaje debe ser del usuario'
            });
        }

        const { model, suggestionsCount, language = 'es' } = req.body;

        const suggestions = await generationService.generateResponseSuggestions(
            conversation,
            lastMessage,
            { model, suggestionsCount, language }
        );

        res.json({
            success: suggestions.success,
            data: suggestions
        });

    } catch (error) {
        logger.error('Error generando sugerencias:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
});

// POST /api/v1/conversations/:id/sentiment - Analizar sentimiento
router.post('/:id/sentiment', async (req, res) => {
    try {
        await trackAPIUsage('conversations.analyzeSentiment', req.user?.id);
        
        const conversation = await Conversation.findOne({ id: req.params.id });
        
        if (!conversation) {
            return res.status(404).json({
                success: false,
                error: 'Conversación no encontrada'
            });
        }

        const { messageId, model, language = 'es' } = req.body;
        
        let textToAnalyze;
        if (messageId) {
            const message = conversation.messages.find(m => m.id === messageId);
            if (!message) {
                return res.status(404).json({
                    success: false,
                    error: 'Mensaje no encontrado'
                });
            }
            textToAnalyze = message.text;
        } else {
            // Analizar toda la conversación
            textToAnalyze = conversation.messages
                .filter(m => m.sender === 'user')
                .map(m => m.text)
                .join(' ');
        }

        const analysis = await generationService.analyzeSentiment(
            textToAnalyze,
            { model, language }
        );

        // Actualizar conversación con análisis de sentimiento
        if (analysis.success && !messageId) {
            conversation.sentiment = {
                score: analysis.score,
                label: analysis.sentiment,
                confidence: analysis.confidence
            };
            await conversation.save();
        }

        res.json({
            success: analysis.success,
            data: analysis
        });

    } catch (error) {
        logger.error('Error analizando sentimiento:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
});

// DELETE /api/v1/conversations/:id - Eliminar conversación
router.delete('/:id', async (req, res) => {
    try {
        await trackAPIUsage('conversations.delete', req.user?.id);
        
        const conversation = await Conversation.findOne({ id: req.params.id });
        
        if (!conversation) {
            return res.status(404).json({
                success: false,
                error: 'Conversación no encontrada'
            });
        }

        // Eliminar embeddings asociados de Qdrant
        const embeddingIds = conversation.messages
            .filter(m => m.embeddingId)
            .map(m => m.embeddingId);

        if (embeddingIds.length > 0) {
            try {
                await deletePoints(embeddingIds);
                logger.info(`Eliminados ${embeddingIds.length} embeddings de Qdrant`);
            } catch (error) {
                logger.warn('Error eliminando embeddings de Qdrant:', error);
            }
        }

        // Eliminar conversación de MongoDB
        await Conversation.deleteOne({ id: req.params.id });

        res.json({
            success: true,
            message: 'Conversación eliminada exitosamente'
        });

    } catch (error) {
        logger.error('Error eliminando conversación:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
});

// GET /api/v1/conversations/analytics - Estadísticas generales
router.get('/analytics/overview', async (req, res) => {
    try {
        await trackAPIUsage('conversations.analytics', req.user?.id);
        
        const analytics = await Conversation.getAnalytics();
        
        res.json({
            success: true,
            data: analytics
        });

    } catch (error) {
        logger.error('Error obteniendo analytics:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
});

// Función auxiliar para procesar embeddings de conversación completa
async function processConversationEmbeddings(conversation) {
    try {
        const processedMessages = await embeddingService.processWhatsAppConversation(conversation);
        
        const qdrantPoints = processedMessages.map(msg => ({
            id: uuidv4(),
            vector: msg.embedding,
            payload: {
                type: 'conversation',
                conversation_id: conversation.id,
                message_id: msg.messageId,
                phone_number: conversation.phoneNumber,
                contact_name: conversation.contact.name || '',
                text: msg.text,
                sender: msg.sender,
                timestamp: msg.timestamp,
                message_type: 'text'
            }
        }));

        await upsertPoints(qdrantPoints);
        
        // Actualizar IDs de embedding en MongoDB
        for (let i = 0; i < processedMessages.length; i++) {
            const message = conversation.messages.find(m => m.id === processedMessages[i].messageId);
            if (message) {
                message.embeddingId = qdrantPoints[i].id;
                message.processed = true;
            }
        }
        
        await conversation.save();
        logger.info(`Procesados embeddings para conversación ${conversation.id}`);
        
    } catch (error) {
        logger.error('Error procesando embeddings de conversación:', error);
    }
}

// Función auxiliar para procesar embedding de mensaje individual
async function processMessageEmbedding(conversation, message) {
    try {
        const contextualText = embeddingService.createContextualText(message, conversation);
        const embeddingData = await embeddingService.generateEmbedding(contextualText);
        
        const qdrantPoint = {
            id: uuidv4(),
            vector: embeddingData.embedding,
            payload: {
                type: 'conversation',
                conversation_id: conversation.id,
                message_id: message.id,
                phone_number: conversation.phoneNumber,
                contact_name: conversation.contact.name || '',
                text: contextualText,
                sender: message.sender,
                timestamp: message.timestamp,
                message_type: message.messageType || 'text'
            }
        };

        await upsertPoints([qdrantPoint]);
        
        // Actualizar mensaje con ID de embedding
        message.embeddingId = qdrantPoint.id;
        message.processed = true;
        
        await conversation.save();
        logger.info(`Procesado embedding para mensaje ${message.id}`);
        
    } catch (error) {
        logger.error('Error procesando embedding de mensaje:', error);
    }
}

module.exports = router;