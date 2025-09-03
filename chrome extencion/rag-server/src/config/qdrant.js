const { QdrantClient } = require('@qdrant/js-client-rest');
const logger = require('../utils/logger');

let qdrantClient = null;
const COLLECTION_NAME = process.env.COLLECTION_NAME || 'whatsapp_conversations';
const EMBEDDING_DIMENSIONS = parseInt(process.env.EMBEDDING_DIMENSIONS) || 1536;

async function initializeQdrant() {
    try {
        const qdrantUrl = process.env.QDRANT_URL || 'http://localhost:6333';
        const apiKey = process.env.QDRANT_API_KEY;
        
        qdrantClient = new QdrantClient({
            url: qdrantUrl,
            ...(apiKey && { apiKey })
        });

        // Verificar conexión
        await qdrantClient.getCollections();
        logger.info('Conectado a Qdrant exitosamente');

        // Crear colección si no existe
        await createCollectionIfNotExists();
        
    } catch (error) {
        logger.error('Error conectando a Qdrant:', error);
        throw error;
    }
}

async function createCollectionIfNotExists() {
    try {
        const collections = await qdrantClient.getCollections();
        const collectionExists = collections.collections.some(
            collection => collection.name === COLLECTION_NAME
        );

        if (!collectionExists) {
            await qdrantClient.createCollection(COLLECTION_NAME, {
                vectors: {
                    size: EMBEDDING_DIMENSIONS,
                    distance: 'Cosine',
                    on_disk: true
                },
                optimizers_config: {
                    default_segment_number: 2,
                    memmap_threshold: 20000
                },
                replication_factor: 1,
                write_consistency_factor: 1
            });

            // Crear índices para filtros
            await qdrantClient.createFieldIndex(COLLECTION_NAME, {
                field_name: 'conversation_id',
                field_schema: 'keyword'
            });

            await qdrantClient.createFieldIndex(COLLECTION_NAME, {
                field_name: 'phone_number',
                field_schema: 'keyword'
            });

            await qdrantClient.createFieldIndex(COLLECTION_NAME, {
                field_name: 'timestamp',
                field_schema: 'datetime'
            });

            await qdrantClient.createFieldIndex(COLLECTION_NAME, {
                field_name: 'message_type',
                field_schema: 'keyword'
            });

            logger.info(`Colección ${COLLECTION_NAME} creada exitosamente`);
        } else {
            logger.info(`Colección ${COLLECTION_NAME} ya existe`);
        }
    } catch (error) {
        logger.error('Error creando colección:', error);
        throw error;
    }
}

async function upsertPoints(points) {
    try {
        const result = await qdrantClient.upsert(COLLECTION_NAME, {
            wait: true,
            points: points
        });
        
        logger.info(`${points.length} puntos insertados en Qdrant`);
        return result;
    } catch (error) {
        logger.error('Error insertando puntos:', error);
        throw error;
    }
}

async function searchPoints(vector, filter = null, limit = 5, scoreThreshold = 0.7) {
    try {
        const searchParams = {
            vector,
            limit,
            score_threshold: scoreThreshold,
            with_payload: true,
            with_vector: false
        };

        if (filter) {
            searchParams.filter = filter;
        }

        const result = await qdrantClient.search(COLLECTION_NAME, searchParams);
        logger.info(`Búsqueda completada, ${result.length} resultados encontrados`);
        
        return result;
    } catch (error) {
        logger.error('Error en búsqueda vectorial:', error);
        throw error;
    }
}

async function deletePoints(pointIds) {
    try {
        const result = await qdrantClient.delete(COLLECTION_NAME, {
            wait: true,
            points: pointIds
        });
        
        logger.info(`${pointIds.length} puntos eliminados`);
        return result;
    } catch (error) {
        logger.error('Error eliminando puntos:', error);
        throw error;
    }
}

async function getCollectionInfo() {
    try {
        const info = await qdrantClient.getCollection(COLLECTION_NAME);
        return info;
    } catch (error) {
        logger.error('Error obteniendo información de colección:', error);
        throw error;
    }
}

async function scrollPoints(filter = null, limit = 100) {
    try {
        const result = await qdrantClient.scroll(COLLECTION_NAME, {
            filter,
            limit,
            with_payload: true,
            with_vector: false
        });
        
        return result;
    } catch (error) {
        logger.error('Error en scroll de puntos:', error);
        throw error;
    }
}

function getClient() {
    if (!qdrantClient) {
        throw new Error('Cliente Qdrant no inicializado');
    }
    return qdrantClient;
}

module.exports = {
    initializeQdrant,
    upsertPoints,
    searchPoints,
    deletePoints,
    getCollectionInfo,
    scrollPoints,
    getClient,
    COLLECTION_NAME
};