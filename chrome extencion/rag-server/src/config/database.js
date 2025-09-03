const mongoose = require('mongoose');
const logger = require('../utils/logger');

let isConnected = false;

async function connectDB() {
    if (isConnected) {
        return;
    }

    try {
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/whatsapp_crm';
        
        await mongoose.connect(mongoURI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
            family: 4
        });

        isConnected = true;
        
        mongoose.connection.on('error', (err) => {
            logger.error('MongoDB connection error:', err);
        });

        mongoose.connection.on('disconnected', () => {
            logger.warn('MongoDB disconnected');
            isConnected = false;
        });

        logger.info('MongoDB connected successfully');
        
    } catch (error) {
        logger.error('Error connecting to MongoDB:', error);
        throw error;
    }
}

async function disconnectDB() {
    if (isConnected) {
        await mongoose.disconnect();
        isConnected = false;
        logger.info('MongoDB disconnected');
    }
}

module.exports = {
    connectDB,
    disconnectDB,
    isConnected: () => isConnected
};