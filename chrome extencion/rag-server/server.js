const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const logger = require('./src/utils/logger');
const { connectDB } = require('./src/config/database');
const { initializeQdrant } = require('./src/config/qdrant');
const { initializeRedis } = require('./src/config/redis');

// Importar rutas
const conversationRoutes = require('./src/routes/conversations');
const embeddingRoutes = require('./src/routes/embeddings');
const retrievalRoutes = require('./src/routes/retrieval');
const generationRoutes = require('./src/routes/generation');
const memoryRoutes = require('./src/routes/memory');
const webhookRoutes = require('./src/routes/webhooks');
const healthRoutes = require('./src/routes/health');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware de seguridad
app.use(helmet());
app.use(compression());

// CORS configurado para la extensión Chrome
app.use(cors({
    origin: [
        'chrome-extension://*',
        'https://web.whatsapp.com',
        'http://localhost:3000',
        'https://ray.cloude.es'
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
    message: {
        error: 'Demasiadas solicitudes, intenta nuevamente más tarde',
        resetTime: new Date(Date.now() + parseInt(process.env.RATE_LIMIT_WINDOW_MS))
    }
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Logging de requests
app.use((req, res, next) => {
    logger.info(`${req.method} ${req.path}`, {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        timestamp: new Date().toISOString()
    });
    next();
});

// Rutas principales
app.use('/api/v1/conversations', conversationRoutes);
app.use('/api/v1/embeddings', embeddingRoutes);
app.use('/api/v1/retrieval', retrievalRoutes);
app.use('/api/v1/generation', generationRoutes);
app.use('/api/v1/memory', memoryRoutes);
app.use('/api/v1/webhooks', webhookRoutes);
app.use('/api/v1/health', healthRoutes);

// Endpoint de información del sistema
app.get('/api/v1/info', (req, res) => {
    res.json({
        name: 'WhatsApp RAG CRM Server',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
        features: {
            vectorDatabase: 'Qdrant',
            embeddings: ['OpenAI', 'Cohere'],
            llms: ['OpenAI GPT-4', 'Anthropic Claude', 'Cohere'],
            memory: 'Conversational with Redis',
            processing: 'Streaming support'
        }
    });
});

// Endpoint raíz
app.get('/', (req, res) => {
    res.json({
        message: 'WhatsApp RAG CRM Server - Sistema avanzado de recuperación y generación',
        docs: '/api/v1/info',
        health: '/api/v1/health'
    });
});

// Manejo de errores 404
app.use('*', (req, res) => {
    res.status(404).json({
        error: 'Endpoint no encontrado',
        path: req.originalUrl,
        method: req.method,
        timestamp: new Date().toISOString()
    });
});

// Manejo global de errores
app.use((err, req, res, next) => {
    logger.error('Error no controlado:', err);
    
    res.status(err.status || 500).json({
        error: process.env.NODE_ENV === 'production' 
            ? 'Error interno del servidor' 
            : err.message,
        timestamp: new Date().toISOString(),
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// Función de inicialización
async function startServer() {
    try {
        // Conectar bases de datos
        await connectDB();
        logger.info('MongoDB conectado exitosamente');
        
        await initializeQdrant();
        logger.info('Qdrant inicializado exitosamente');
        
        await initializeRedis();
        logger.info('Redis conectado exitosamente');
        
        // Iniciar servidor
        app.listen(PORT, () => {
            logger.info(`🚀 Servidor RAG CRM iniciado en puerto ${PORT}`);
            logger.info(`📊 Dashboard disponible en http://localhost:${PORT}`);
            logger.info(`🔗 API docs en http://localhost:${PORT}/api/v1/info`);
        });
        
    } catch (error) {
        logger.error('Error iniciando servidor:', error);
        process.exit(1);
    }
}

// Manejo de shutdown graceful
process.on('SIGTERM', () => {
    logger.info('Cerrando servidor gracefully...');
    process.exit(0);
});

process.on('SIGINT', () => {
    logger.info('Cerrando servidor gracefully...');
    process.exit(0);
});

// Iniciar servidor
if (require.main === module) {
    startServer();
}

module.exports = app;