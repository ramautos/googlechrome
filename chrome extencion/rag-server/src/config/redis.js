const redis = require('redis');
const logger = require('../utils/logger');

let redisClient = null;

async function initializeRedis() {
    try {
        const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
        
        redisClient = redis.createClient({
            url: redisUrl,
            password: process.env.REDIS_PASSWORD,
            retry_strategy: (options) => {
                if (options.error && options.error.code === 'ECONNREFUSED') {
                    logger.error('Redis server connection refused');
                    return new Error('Redis server connection refused');
                }
                if (options.total_retry_time > 1000 * 60 * 60) {
                    return new Error('Retry time exhausted');
                }
                if (options.attempt > 10) {
                    return undefined;
                }
                return Math.min(options.attempt * 100, 3000);
            }
        });

        redisClient.on('error', (err) => {
            logger.error('Redis client error:', err);
        });

        redisClient.on('connect', () => {
            logger.info('Redis connected successfully');
        });

        redisClient.on('reconnecting', () => {
            logger.info('Redis reconnecting...');
        });

        redisClient.on('ready', () => {
            logger.info('Redis ready for operations');
        });

        await redisClient.connect();
        
    } catch (error) {
        logger.error('Error connecting to Redis:', error);
        throw error;
    }
}

// Funciones de caché para embeddings
async function cacheEmbedding(text, embedding, ttl = 3600) {
    try {
        const key = `embedding:${Buffer.from(text).toString('base64')}`;
        await redisClient.setEx(key, ttl, JSON.stringify(embedding));
        logger.debug(`Embedding cacheado para texto de ${text.length} caracteres`);
    } catch (error) {
        logger.error('Error cacheando embedding:', error);
    }
}

async function getCachedEmbedding(text) {
    try {
        const key = `embedding:${Buffer.from(text).toString('base64')}`;
        const cached = await redisClient.get(key);
        if (cached) {
            logger.debug(`Embedding encontrado en caché para texto de ${text.length} caracteres`);
            return JSON.parse(cached);
        }
        return null;
    } catch (error) {
        logger.error('Error obteniendo embedding del caché:', error);
        return null;
    }
}

// Funciones de memoria conversacional
async function storeConversationMemory(conversationId, memory, ttl = 86400) {
    try {
        const key = `memory:${conversationId}`;
        await redisClient.setEx(key, ttl, JSON.stringify(memory));
        logger.debug(`Memoria conversacional almacenada: ${conversationId}`);
    } catch (error) {
        logger.error('Error almacenando memoria conversacional:', error);
    }
}

async function getConversationMemory(conversationId) {
    try {
        const key = `memory:${conversationId}`;
        const memory = await redisClient.get(key);
        if (memory) {
            logger.debug(`Memoria conversacional recuperada: ${conversationId}`);
            return JSON.parse(memory);
        }
        return null;
    } catch (error) {
        logger.error('Error obteniendo memoria conversacional:', error);
        return null;
    }
}

async function updateConversationMemory(conversationId, newData, ttl = 86400) {
    try {
        const existing = await getConversationMemory(conversationId) || {};
        const updated = {
            ...existing,
            ...newData,
            lastUpdated: new Date().toISOString()
        };
        await storeConversationMemory(conversationId, updated, ttl);
        return updated;
    } catch (error) {
        logger.error('Error actualizando memoria conversacional:', error);
        throw error;
    }
}

// Funciones de sesión y estado
async function setSessionData(sessionId, data, ttl = 3600) {
    try {
        const key = `session:${sessionId}`;
        await redisClient.setEx(key, ttl, JSON.stringify(data));
        logger.debug(`Datos de sesión almacenados: ${sessionId}`);
    } catch (error) {
        logger.error('Error almacenando datos de sesión:', error);
    }
}

async function getSessionData(sessionId) {
    try {
        const key = `session:${sessionId}`;
        const data = await redisClient.get(key);
        if (data) {
            logger.debug(`Datos de sesión recuperados: ${sessionId}`);
            return JSON.parse(data);
        }
        return null;
    } catch (error) {
        logger.error('Error obteniendo datos de sesión:', error);
        return null;
    }
}

// Funciones de rate limiting personalizado
async function incrementRateLimit(identifier, windowSeconds = 3600, maxRequests = 100) {
    try {
        const key = `rate_limit:${identifier}`;
        const current = await redisClient.incr(key);
        
        if (current === 1) {
            await redisClient.expire(key, windowSeconds);
        }
        
        return {
            current,
            remaining: Math.max(0, maxRequests - current),
            resetTime: await redisClient.ttl(key)
        };
    } catch (error) {
        logger.error('Error en rate limiting:', error);
        return { current: 0, remaining: maxRequests, resetTime: windowSeconds };
    }
}

// Funciones de caché de respuestas generadas
async function cacheGeneratedResponse(queryHash, response, ttl = 1800) {
    try {
        const key = `response:${queryHash}`;
        await redisClient.setEx(key, ttl, JSON.stringify(response));
        logger.debug(`Respuesta generada cacheada: ${queryHash}`);
    } catch (error) {
        logger.error('Error cacheando respuesta generada:', error);
    }
}

async function getCachedResponse(queryHash) {
    try {
        const key = `response:${queryHash}`;
        const response = await redisClient.get(key);
        if (response) {
            logger.debug(`Respuesta encontrada en caché: ${queryHash}`);
            return JSON.parse(response);
        }
        return null;
    } catch (error) {
        logger.error('Error obteniendo respuesta del caché:', error);
        return null;
    }
}

// Función para limpiar caché
async function clearCache(pattern = '*') {
    try {
        const keys = await redisClient.keys(pattern);
        if (keys.length > 0) {
            await redisClient.del(keys);
            logger.info(`${keys.length} claves de caché eliminadas`);
        }
        return keys.length;
    } catch (error) {
        logger.error('Error limpiando caché:', error);
        throw error;
    }
}

// Funciones de análisis y estadísticas
async function trackAPIUsage(endpoint, userId = 'anonymous') {
    try {
        const today = new Date().toISOString().split('T')[0];
        const key = `stats:api:${today}:${endpoint}:${userId}`;
        await redisClient.incr(key);
        await redisClient.expire(key, 86400 * 7); // Mantener por 7 días
    } catch (error) {
        logger.error('Error tracking API usage:', error);
    }
}

function getClient() {
    if (!redisClient) {
        throw new Error('Cliente Redis no inicializado');
    }
    return redisClient;
}

async function disconnect() {
    if (redisClient) {
        await redisClient.disconnect();
        logger.info('Redis disconnected');
    }
}

module.exports = {
    initializeRedis,
    cacheEmbedding,
    getCachedEmbedding,
    storeConversationMemory,
    getConversationMemory,
    updateConversationMemory,
    setSessionData,
    getSessionData,
    incrementRateLimit,
    cacheGeneratedResponse,
    getCachedResponse,
    clearCache,
    trackAPIUsage,
    getClient,
    disconnect
};