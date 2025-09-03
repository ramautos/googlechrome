// AI Cache Manager V2 - Sistema de cache inteligente avanzado
// Incluye machine learning básico y optimización predictiva

class AICacheManagerV2 {
    constructor() {
        this.version = '2.0.0';
        this.cachePrefix = 'ai_cache_v2_';
        this.indexPrefix = 'ai_index_v2_';
        this.config = {
            maxCacheSize: 100,
            cacheExpiration: 7 * 24 * 60 * 60 * 1000, // 7 días
            similarityThreshold: 0.80,
            preloadThreshold: 0.95, // Confianza para preload
            maxIndexSize: 1000,
            compressionEnabled: true,
            mlPredictionEnabled: true
        };
        
        this.metrics = {
            hits: 0,
            misses: 0,
            saves: 0,
            predictions: 0,
            correctPredictions: 0
        };

        this.searchIndex = new Map(); // Índice invertido para búsqueda rápida
        this.accessPatterns = new Map(); // Patrones de acceso para ML
        this.semanticVectors = new Map(); // Vectores semánticos
        
        this.init();
    }

    async init() {
        await this.loadSearchIndex();
        await this.loadAccessPatterns();
        await this.cleanExpiredCache();
        this.startBackgroundTasks();
        console.log('AI Cache Manager V2 inicializado');
    }

    /**
     * BÚSQUEDA SEMÁNTICA AVANZADA
     */
    async findSemanticMatch(url, title, action, content = '') {
        const startTime = Date.now();
        
        try {
            // Crear vector semántico de la query
            const queryVector = this.createSemanticVector(url, title, content, action);
            
            // Búsqueda por índice semántico
            const candidates = await this.searchSemanticIndex(queryVector, action);
            
            if (candidates.length === 0) {
                this.metrics.misses++;
                return null;
            }

            // Evaluar candidatos por similaridad
            let bestMatch = null;
            let highestSimilarity = 0;

            for (const candidate of candidates) {
                const cachedEntry = await this.getFromStorage(candidate.cacheKey);
                if (!cachedEntry || this.isCacheExpired(cachedEntry)) continue;

                const similarity = this.calculateSemanticSimilarity(
                    queryVector,
                    candidate.vector
                );

                if (similarity > highestSimilarity && similarity >= this.config.similarityThreshold) {
                    highestSimilarity = similarity;
                    bestMatch = { 
                        ...cachedEntry, 
                        similarity,
                        cacheKey: candidate.cacheKey 
                    };
                }
            }

            const searchTime = Date.now() - startTime;
            
            if (bestMatch) {
                this.metrics.hits++;
                console.log(`Cache semántico encontrado: ${(highestSimilarity * 100).toFixed(1)}% en ${searchTime}ms`);
                
                // Actualizar patrones de acceso
                this.updateAccessPattern(bestMatch.cacheKey, url, title, action);
                
                // Actualizar timestamp de último uso
                bestMatch.lastUsed = Date.now();
                bestMatch.hitCount = (bestMatch.hitCount || 0) + 1;
                await this.saveToStorage(bestMatch.cacheKey, bestMatch);

                return {
                    data: bestMatch.data,
                    similarity: highestSimilarity,
                    cacheKey: bestMatch.cacheKey,
                    fromCache: true,
                    searchTime: searchTime,
                    metadata: bestMatch.metadata || {}
                };
            }

            this.metrics.misses++;
            return null;

        } catch (error) {
            console.error('Error en búsqueda semántica:', error);
            this.metrics.misses++;
            return null;
        }
    }

    /**
     * GUARDAR CON INDEXACIÓN SEMÁNTICA
     */
    async saveToSemanticCache(url, title, action, data, content = '', metadata = {}) {
        try {
            const cacheKey = this.generateCacheKey(url, title, action, content);
            const vector = this.createSemanticVector(url, title, content, action);
            
            // Comprimir datos si está habilitado
            const compressedData = this.config.compressionEnabled ? 
                this.compressData(data) : data;
            
            const cacheEntry = {
                data: compressedData,
                originalSize: JSON.stringify(data).length,
                compressed: this.config.compressionEnabled,
                action: action,
                vector: vector,
                url: url,
                title: title,
                content: content ? this.hashContent(content) : null,
                metadata: {
                    ...metadata,
                    created: Date.now(),
                    version: this.version
                },
                timestamp: Date.now(),
                lastUsed: Date.now(),
                hitCount: 0,
                quality: this.assessCacheQuality(data, action)
            };

            // Guardar entrada
            await this.saveToStorage(cacheKey, cacheEntry);

            // Actualizar índice semántico
            await this.updateSemanticIndex(cacheKey, vector, action);

            // Gestionar tamaño del cache
            await this.intelligentCacheEviction();

            this.metrics.saves++;
            console.log(`Cache semántico guardado: ${cacheKey}`);

            // Predicción de uso futuro
            if (this.config.mlPredictionEnabled) {
                this.predictFutureUsage(cacheKey, url, title, action);
            }

            return cacheKey;

        } catch (error) {
            console.error('Error guardando cache semántico:', error);
            return null;
        }
    }

    /**
     * CREAR VECTOR SEMÁNTICO
     */
    createSemanticVector(url, title, content, action) {
        // Vector multidimensional que captura semántica del contexto
        const vector = {
            // Características del dominio
            domain: this.extractDomainFeatures(url),
            
            // Características del título
            titleFeatures: this.extractTextFeatures(title),
            
            // Características del contenido
            contentFeatures: content ? this.extractTextFeatures(content) : null,
            
            // Características de la acción
            actionFeatures: this.extractActionFeatures(action),
            
            // Características temporales
            timeFeatures: this.extractTimeFeatures(),
            
            // Características de contexto
            contextFeatures: this.extractContextFeatures(url, title)
        };

        return vector;
    }

    extractDomainFeatures(url) {
        try {
            const urlObj = new URL(url);
            const domain = urlObj.hostname;
            const path = urlObj.pathname;
            
            return {
                tld: domain.split('.').pop(),
                subdomain: domain.split('.').length > 2 ? domain.split('.')[0] : null,
                pathDepth: path.split('/').length - 1,
                hasQuery: urlObj.search.length > 0,
                isSecure: urlObj.protocol === 'https:',
                domainLength: domain.length,
                pathLength: path.length
            };
        } catch (error) {
            return { error: true };
        }
    }

    extractTextFeatures(text) {
        if (!text) return null;
        
        const words = text.toLowerCase().split(/\s+/);
        const uniqueWords = new Set(words);
        
        return {
            wordCount: words.length,
            uniqueWordCount: uniqueWords.size,
            avgWordLength: words.reduce((sum, word) => sum + word.length, 0) / words.length,
            hasNumbers: /\d/.test(text),
            hasSpecialChars: /[!@#$%^&*(),.?":{}|<>]/.test(text),
            language: this.detectLanguage(text),
            sentiment: this.analyzeSentiment(text),
            topics: this.extractTopics(text),
            keywords: this.extractKeywords(text)
        };
    }

    extractActionFeatures(action) {
        return {
            type: action,
            complexity: this.getActionComplexity(action),
            category: this.getActionCategory(action),
            expectedDuration: this.getExpectedDuration(action)
        };
    }

    extractTimeFeatures() {
        const now = new Date();
        return {
            dayOfWeek: now.getDay(),
            hour: now.getHours(),
            month: now.getMonth(),
            isWeekend: now.getDay() === 0 || now.getDay() === 6,
            isBusinessHours: now.getHours() >= 9 && now.getHours() <= 17,
            quarter: Math.floor(now.getMonth() / 3) + 1
        };
    }

    extractContextFeatures(url, title) {
        return {
            industry: this.detectIndustry(url, title),
            businessType: this.detectBusinessType(url, title),
            userIntent: this.detectUserIntent(url, title),
            urgencyLevel: this.detectUrgencyLevel(title),
            commercialIntent: this.detectCommercialIntent(url, title)
        };
    }

    /**
     * CALCULAR SIMILARIDAD SEMÁNTICA
     */
    calculateSemanticSimilarity(vector1, vector2) {
        let totalSimilarity = 0;
        let weightSum = 0;

        // Definir pesos para diferentes características
        const weights = {
            domain: 0.2,
            titleFeatures: 0.3,
            contentFeatures: 0.2,
            actionFeatures: 0.15,
            timeFeatures: 0.05,
            contextFeatures: 0.1
        };

        // Calcular similaridad para cada característica
        for (const [feature, weight] of Object.entries(weights)) {
            if (vector1[feature] && vector2[feature]) {
                const similarity = this.calculateFeatureSimilarity(
                    vector1[feature], 
                    vector2[feature], 
                    feature
                );
                totalSimilarity += similarity * weight;
                weightSum += weight;
            }
        }

        return weightSum > 0 ? totalSimilarity / weightSum : 0;
    }

    calculateFeatureSimilarity(features1, features2, featureType) {
        switch (featureType) {
            case 'domain':
                return this.calculateDomainSimilarity(features1, features2);
            case 'titleFeatures':
            case 'contentFeatures':
                return this.calculateTextSimilarity(features1, features2);
            case 'actionFeatures':
                return features1.type === features2.type ? 1.0 : 0.0;
            case 'timeFeatures':
                return this.calculateTimeSimilarity(features1, features2);
            case 'contextFeatures':
                return this.calculateContextSimilarity(features1, features2);
            default:
                return 0;
        }
    }

    calculateDomainSimilarity(domain1, domain2) {
        let similarity = 0;
        let factors = 0;

        // TLD coincidence
        if (domain1.tld === domain2.tld) similarity += 0.3;
        factors += 0.3;

        // Path depth similarity
        const depthDiff = Math.abs(domain1.pathDepth - domain2.pathDepth);
        similarity += Math.max(0, (5 - depthDiff) / 5) * 0.2;
        factors += 0.2;

        // Security similarity
        if (domain1.isSecure === domain2.isSecure) similarity += 0.1;
        factors += 0.1;

        // Length similarity
        const lengthDiff = Math.abs(domain1.domainLength - domain2.domainLength);
        similarity += Math.max(0, (20 - lengthDiff) / 20) * 0.2;
        factors += 0.2;

        // Query similarity
        if (domain1.hasQuery === domain2.hasQuery) similarity += 0.2;
        factors += 0.2;

        return factors > 0 ? similarity / factors : 0;
    }

    calculateTextSimilarity(text1, text2) {
        if (!text1 || !text2) return 0;

        let similarity = 0;
        let factors = 0;

        // Word count similarity
        const wordCountDiff = Math.abs(text1.wordCount - text2.wordCount);
        similarity += Math.max(0, (100 - wordCountDiff) / 100) * 0.2;
        factors += 0.2;

        // Language similarity
        if (text1.language === text2.language) similarity += 0.2;
        factors += 0.2;

        // Sentiment similarity  
        const sentimentDiff = Math.abs(text1.sentiment - text2.sentiment);
        similarity += Math.max(0, (2 - sentimentDiff) / 2) * 0.1;
        factors += 0.1;

        // Keywords overlap
        const keywordsOverlap = this.calculateArrayOverlap(text1.keywords, text2.keywords);
        similarity += keywordsOverlap * 0.3;
        factors += 0.3;

        // Topics overlap
        const topicsOverlap = this.calculateArrayOverlap(text1.topics, text2.topics);
        similarity += topicsOverlap * 0.2;
        factors += 0.2;

        return factors > 0 ? similarity / factors : 0;
    }

    calculateTimeSimilarity(time1, time2) {
        let similarity = 0;
        let factors = 0;

        // Day of week
        if (time1.dayOfWeek === time2.dayOfWeek) similarity += 0.3;
        factors += 0.3;

        // Hour similarity (within 2 hours)
        const hourDiff = Math.abs(time1.hour - time2.hour);
        similarity += Math.max(0, (2 - hourDiff) / 2) * 0.3;
        factors += 0.3;

        // Business hours
        if (time1.isBusinessHours === time2.isBusinessHours) similarity += 0.2;
        factors += 0.2;

        // Weekend
        if (time1.isWeekend === time2.isWeekend) similarity += 0.2;
        factors += 0.2;

        return factors > 0 ? similarity / factors : 0;
    }

    calculateContextSimilarity(context1, context2) {
        let similarity = 0;
        let factors = 0;

        // Industry
        if (context1.industry === context2.industry) similarity += 0.4;
        factors += 0.4;

        // Business type
        if (context1.businessType === context2.businessType) similarity += 0.2;
        factors += 0.2;

        // User intent
        if (context1.userIntent === context2.userIntent) similarity += 0.3;
        factors += 0.3;

        // Commercial intent
        if (context1.commercialIntent === context2.commercialIntent) similarity += 0.1;
        factors += 0.1;

        return factors > 0 ? similarity / factors : 0;
    }

    /**
     * ÍNDICE SEMÁNTICO
     */
    async updateSemanticIndex(cacheKey, vector, action) {
        const indexKey = `${this.indexPrefix}${action}`;
        let index = await this.getFromStorage(indexKey) || { entries: [] };
        
        // Agregar nueva entrada
        index.entries.push({
            cacheKey: cacheKey,
            vector: vector,
            timestamp: Date.now()
        });

        // Limitar tamaño del índice
        if (index.entries.length > this.config.maxIndexSize) {
            index.entries = index.entries
                .sort((a, b) => b.timestamp - a.timestamp)
                .slice(0, this.config.maxIndexSize);
        }

        await this.saveToStorage(indexKey, index);
    }

    async searchSemanticIndex(queryVector, action) {
        const indexKey = `${this.indexPrefix}${action}`;
        const index = await this.getFromStorage(indexKey);
        
        if (!index || !index.entries) return [];
        
        // Pre-filtrar por características obvias para mejorar performance
        return index.entries.filter(entry => {
            // Filtros rápidos basados en características básicas
            if (entry.vector.actionFeatures?.type !== action) return false;
            if (entry.vector.contextFeatures?.industry !== queryVector.contextFeatures?.industry) {
                // Solo permitir si tienen alta similaridad de dominio
                const domainSim = this.calculateFeatureSimilarity(
                    queryVector.domain, 
                    entry.vector.domain, 
                    'domain'
                );
                if (domainSim < 0.7) return false;
            }
            return true;
        });
    }

    /**
     * MACHINE LEARNING PREDICTIVO
     */
    predictFutureUsage(cacheKey, url, title, action) {
        if (!this.config.mlPredictionEnabled) return;

        // Analizar patrones de acceso
        const pattern = this.analyzeAccessPattern(url, title, action);
        
        // Predecir probabilidad de uso futuro
        const usageProbability = this.calculateUsageProbability(pattern);
        
        this.metrics.predictions++;
        
        if (usageProbability > this.config.preloadThreshold) {
            console.log(`Alta probabilidad de reuso: ${(usageProbability * 100).toFixed(1)}%`);
            
            // Marcar para preload
            this.markForPreload(cacheKey, usageProbability);
        }

        // Actualizar modelo de predicción
        this.updatePredictionModel(pattern, usageProbability);
    }

    analyzeAccessPattern(url, title, action) {
        const domain = new URL(url).hostname;
        const hour = new Date().getHours();
        const dayOfWeek = new Date().getDay();
        
        const patternKey = `${domain}_${action}`;
        let pattern = this.accessPatterns.get(patternKey) || {
            accesses: [],
            totalAccesses: 0
        };

        // Agregar acceso actual
        pattern.accesses.push({
            timestamp: Date.now(),
            hour: hour,
            dayOfWeek: dayOfWeek,
            url: url,
            title: title
        });

        pattern.totalAccesses++;

        // Mantener solo últimos 100 accesos
        if (pattern.accesses.length > 100) {
            pattern.accesses = pattern.accesses.slice(-100);
        }

        this.accessPatterns.set(patternKey, pattern);
        return pattern;
    }

    calculateUsageProbability(pattern) {
        if (pattern.totalAccesses < 3) return 0.1; // Insuficientes datos

        const now = new Date();
        const currentHour = now.getHours();
        const currentDay = now.getDay();

        // Análisis temporal
        const hourFrequency = pattern.accesses.filter(a => 
            Math.abs(a.hour - currentHour) <= 1
        ).length / pattern.accesses.length;

        const dayFrequency = pattern.accesses.filter(a => 
            a.dayOfWeek === currentDay
        ).length / pattern.accesses.length;

        // Análisis de tendencia
        const recentAccesses = pattern.accesses.filter(a => 
            Date.now() - a.timestamp < 24 * 60 * 60 * 1000 // Últimas 24h
        ).length;

        const trendFactor = recentAccesses / Math.min(pattern.accesses.length, 24);

        // Combinar factores
        const probability = (hourFrequency * 0.4) + (dayFrequency * 0.3) + (trendFactor * 0.3);
        
        return Math.min(probability, 0.95); // Max 95%
    }

    /**
     * EVICTION INTELIGENTE
     */
    async intelligentCacheEviction() {
        const allKeys = await this.getAllCacheKeys();
        
        if (allKeys.length <= this.config.maxCacheSize) return;

        console.log(`Iniciando eviction inteligente: ${allKeys.length}/${this.config.maxCacheSize}`);

        // Obtener todas las entradas con métricas
        const entries = [];
        for (const key of allKeys) {
            const entry = await this.getFromStorage(key);
            if (entry) {
                const score = this.calculateEvictionScore(entry);
                entries.push({ key, entry, score });
            }
        }

        // Ordenar por score (menor score = más probable de ser eliminado)
        entries.sort((a, b) => a.score - b.score);

        // Eliminar las entradas con menor score
        const toRemove = entries.slice(0, entries.length - this.config.maxCacheSize);
        
        for (const { key, entry } of toRemove) {
            await this.removeFromStorage(key);
            console.log(`Cache eliminado: ${key} (score: ${entry.score?.toFixed(2)})`);
        }

        console.log(`Eviction completada: ${toRemove.length} entradas eliminadas`);
    }

    calculateEvictionScore(entry) {
        const now = Date.now();
        const age = now - entry.timestamp;
        const lastUsedAge = now - (entry.lastUsed || entry.timestamp);
        const hitCount = entry.hitCount || 0;
        const quality = entry.quality || 0.5;

        // Factores de scoring
        const ageFactor = Math.exp(-age / (24 * 60 * 60 * 1000)); // Exponential decay
        const usageFactor = Math.exp(-lastUsedAge / (7 * 24 * 60 * 60 * 1000));
        const hitFactor = Math.min(hitCount / 10, 1); // Normalize hits
        const qualityFactor = quality;

        // Score combinado (0-1, mayor = más valioso)
        const score = (ageFactor * 0.2) + (usageFactor * 0.3) + (hitFactor * 0.3) + (qualityFactor * 0.2);
        
        return score;
    }

    assessCacheQuality(data, action) {
        try {
            // Evaluar calidad basada en el contenido
            const dataStr = JSON.stringify(data);
            
            let quality = 0.5; // Base quality
            
            // Factor de tamaño (contenido más rico = mayor calidad)
            if (dataStr.length > 1000) quality += 0.2;
            if (dataStr.length > 5000) quality += 0.1;
            
            // Factor de estructura (JSON estructurado = mayor calidad)
            if (typeof data === 'object' && data.secciones) quality += 0.2;
            
            // Factor de completitud
            if (data.probabilidad && data.nivelRiesgo) quality += 0.1;
            
            return Math.min(quality, 1.0);
        } catch (error) {
            return 0.3; // Low quality por defecto
        }
    }

    /**
     * TAREAS DE FONDO
     */
    startBackgroundTasks() {
        // Cleanup periódico cada hora
        setInterval(() => {
            this.cleanExpiredCache();
            this.saveAccessPatterns();
        }, 60 * 60 * 1000);

        // Optimización cada 6 horas
        setInterval(() => {
            this.optimizeIndex();
            this.compactStorage();
        }, 6 * 60 * 60 * 1000);

        // Métricas cada 15 minutos
        setInterval(() => {
            this.logMetrics();
        }, 15 * 60 * 1000);
    }

    async optimizeIndex() {
        console.log('Optimizando índices semánticos...');
        
        const indexKeys = await this.getAllCacheKeys();
        const semanticIndexKeys = indexKeys.filter(key => key.startsWith(this.indexPrefix));
        
        for (const indexKey of semanticIndexKeys) {
            const index = await this.getFromStorage(indexKey);
            if (index && index.entries) {
                // Remover entradas de cache eliminado
                const validEntries = [];
                for (const entry of index.entries) {
                    const cached = await this.getFromStorage(entry.cacheKey);
                    if (cached && !this.isCacheExpired(cached)) {
                        validEntries.push(entry);
                    }
                }
                
                if (validEntries.length !== index.entries.length) {
                    index.entries = validEntries;
                    await this.saveToStorage(indexKey, index);
                    console.log(`Índice optimizado: ${indexKey}, ${validEntries.length} entradas`);
                }
            }
        }
    }

    async compactStorage() {
        // Compactar storage eliminando fragmentación
        console.log('Compactando storage...');
        
        const allData = await new Promise(resolve => {
            chrome.storage.local.get(null, resolve);
        });

        const cacheData = {};
        for (const [key, value] of Object.entries(allData)) {
            if (key.startsWith(this.cachePrefix) || key.startsWith(this.indexPrefix)) {
                if (!this.isCacheExpired(value)) {
                    cacheData[key] = value;
                }
            }
        }

        // Limpiar storage y reescribir datos válidos
        await new Promise(resolve => {
            chrome.storage.local.clear(resolve);
        });

        await new Promise(resolve => {
            chrome.storage.local.set(cacheData, resolve);
        });

        console.log('Storage compactado');
    }

    logMetrics() {
        const hitRate = this.metrics.hits + this.metrics.misses > 0 ? 
            this.metrics.hits / (this.metrics.hits + this.metrics.misses) : 0;
        
        const predictionAccuracy = this.metrics.predictions > 0 ?
            this.metrics.correctPredictions / this.metrics.predictions : 0;

        console.log('AI Cache Metrics:', {
            hitRate: `${(hitRate * 100).toFixed(1)}%`,
            totalHits: this.metrics.hits,
            totalMisses: this.metrics.misses,
            totalSaves: this.metrics.saves,
            predictionAccuracy: `${(predictionAccuracy * 100).toFixed(1)}%`,
            activePatterns: this.accessPatterns.size
        });
    }

    // UTILITY METHODS ADICIONALES
    detectLanguage(text) {
        const spanishWords = ['el', 'la', 'de', 'que', 'y', 'en', 'un', 'es', 'se', 'no', 'te', 'lo', 'le', 'da', 'su', 'por', 'son', 'con', 'para'];
        const englishWords = ['the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at'];

        const words = text.toLowerCase().match(/\b\w+\b/g) || [];
        const spanishCount = words.filter(word => spanishWords.includes(word)).length;
        const englishCount = words.filter(word => englishWords.includes(word)).length;

        return spanishCount > englishCount ? 'es' : 'en';
    }

    analyzeSentiment(text) {
        // Análisis de sentimiento simple (-1 a 1)
        const positiveWords = ['good', 'great', 'excellent', 'amazing', 'bueno', 'excelente', 'increíble'];
        const negativeWords = ['bad', 'terrible', 'awful', 'horrible', 'malo', 'terrible', 'horrible'];

        const words = text.toLowerCase().split(/\s+/);
        let sentiment = 0;

        for (const word of words) {
            if (positiveWords.includes(word)) sentiment += 0.1;
            if (negativeWords.includes(word)) sentiment -= 0.1;
        }

        return Math.max(-1, Math.min(1, sentiment));
    }

    extractTopics(text) {
        // Extracción simple de tópicos
        const topicKeywords = {
            'technology': ['software', 'app', 'tech', 'digital', 'cloud'],
            'business': ['business', 'company', 'service', 'product'],
            'sales': ['price', 'buy', 'sell', 'offer', 'deal'],
            'support': ['help', 'support', 'issue', 'problem']
        };

        const words = text.toLowerCase().split(/\s+/);
        const topics = [];

        for (const [topic, keywords] of Object.entries(topicKeywords)) {
            if (keywords.some(keyword => words.includes(keyword))) {
                topics.push(topic);
            }
        }

        return topics;
    }

    extractKeywords(text) {
        return text
            .toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter(word => word.length > 3)
            .filter(word => !this.isStopWord(word))
            .slice(0, 20);
    }

    isStopWord(word) {
        const stopWords = ['este', 'esta', 'estas', 'estos', 'para', 'con', 'por', 'en', 'de', 'la', 'el', 'y', 'a', 'que', 'se', 'del', 'es', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
        return stopWords.includes(word);
    }

    detectIndustry(url, title) {
        const text = (url + ' ' + title).toLowerCase();
        const industries = {
            'technology': ['tech', 'software', 'app', 'digital', 'saas', 'cloud'],
            'healthcare': ['health', 'medical', 'doctor', 'clinic'],
            'finance': ['bank', 'financial', 'invest', 'loan'],
            'education': ['education', 'course', 'training', 'school'],
            'ecommerce': ['shop', 'store', 'buy', 'product'],
            'realestate': ['property', 'real estate', 'house', 'home']
        };

        for (const [industry, keywords] of Object.entries(industries)) {
            if (keywords.some(keyword => text.includes(keyword))) {
                return industry;
            }
        }

        return 'general';
    }

    detectBusinessType(url, title) {
        const text = (url + ' ' + title).toLowerCase();
        if (text.includes('b2b') || text.includes('enterprise')) return 'b2b';
        if (text.includes('b2c') || text.includes('consumer')) return 'b2c';
        return 'mixed';
    }

    detectUserIntent(url, title) {
        const text = (url + ' ' + title).toLowerCase();
        if (text.includes('price') || text.includes('buy') || text.includes('purchase')) return 'transactional';
        if (text.includes('how') || text.includes('guide') || text.includes('tutorial')) return 'informational';
        if (text.includes('vs') || text.includes('compare') || text.includes('review')) return 'research';
        return 'navigational';
    }

    detectUrgencyLevel(title) {
        const urgentWords = ['urgent', 'now', 'immediate', 'asap', 'urgente', 'ahora'];
        const text = title.toLowerCase();
        return urgentWords.some(word => text.includes(word)) ? 'high' : 'medium';
    }

    detectCommercialIntent(url, title) {
        const commercialWords = ['buy', 'price', 'cost', 'purchase', 'order', 'comprar', 'precio'];
        const text = (url + ' ' + title).toLowerCase();
        return commercialWords.some(word => text.includes(word)) ? 'high' : 'low';
    }

    getActionComplexity(action) {
        const complexity = {
            'resumir': 'medium',
            'speech_de_venta': 'high',
            'analisis_emocional': 'high',
            'manejo_objeciones': 'medium',
            'seguimiento_inteligente': 'medium'
        };
        return complexity[action] || 'medium';
    }

    getActionCategory(action) {
        const categories = {
            'resumir': 'analysis',
            'speech_de_venta': 'sales',
            'analisis_emocional': 'analysis',
            'manejo_objeciones': 'sales',
            'seguimiento_inteligente': 'automation'
        };
        return categories[action] || 'general';
    }

    getExpectedDuration(action) {
        const durations = {
            'resumir': 5000,
            'speech_de_venta': 8000,
            'analisis_emocional': 4000,
            'manejo_objeciones': 6000,
            'seguimiento_inteligente': 3000
        };
        return durations[action] || 5000;
    }

    calculateArrayOverlap(arr1, arr2) {
        if (!arr1 || !arr2 || arr1.length === 0 || arr2.length === 0) return 0;
        
        const set1 = new Set(arr1);
        const intersection = arr2.filter(x => set1.has(x));
        const union = [...new Set([...arr1, ...arr2])];
        
        return intersection.length / union.length;
    }

    compressData(data) {
        // Compresión simple eliminando espacios en JSON
        return JSON.stringify(data);
    }

    hashContent(content) {
        // Hash simple del contenido para comparación
        let hash = 0;
        for (let i = 0; i < content.length; i++) {
            const char = content.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return Math.abs(hash).toString(36);
    }

    generateCacheKey(url, title, action, content) {
        const normalizedUrl = this.normalizeUrl(url);
        const contentHash = content ? this.hashContent(content) : '';
        
        const keyData = {
            url: normalizedUrl,
            title: title?.toLowerCase().trim(),
            action: action,
            contentHash: contentHash
        };
        
        return this.cachePrefix + this.simpleHash(JSON.stringify(keyData));
    }

    normalizeUrl(url) {
        try {
            const urlObj = new URL(url);
            urlObj.searchParams.delete('utm_source');
            urlObj.searchParams.delete('utm_medium');
            urlObj.searchParams.delete('utm_campaign');
            urlObj.searchParams.delete('fbclid');
            urlObj.searchParams.delete('gclid');
            return urlObj.href;
        } catch (error) {
            return url;
        }
    }

    simpleHash(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return Math.abs(hash).toString(36);
    }

    // STORAGE METHODS
    async getAllCacheKeys() {
        return new Promise((resolve) => {
            chrome.storage.local.get(null, (items) => {
                const cacheKeys = Object.keys(items).filter(key => 
                    key.startsWith(this.cachePrefix)
                );
                resolve(cacheKeys);
            });
        });
    }

    async getFromStorage(key) {
        return new Promise((resolve) => {
            chrome.storage.local.get([key], (result) => {
                resolve(result[key] || null);
            });
        });
    }

    async saveToStorage(key, data) {
        return new Promise((resolve) => {
            chrome.storage.local.set({ [key]: data }, resolve);
        });
    }

    async removeFromStorage(key) {
        return new Promise((resolve) => {
            chrome.storage.local.remove([key], resolve);
        });
    }

    async cleanExpiredCache() {
        const allKeys = await this.getAllCacheKeys();
        let cleanedCount = 0;
        
        for (const key of allKeys) {
            const entry = await this.getFromStorage(key);
            if (entry && this.isCacheExpired(entry)) {
                await this.removeFromStorage(key);
                cleanedCount++;
            }
        }
        
        if (cleanedCount > 0) {
            console.log(`Cache limpiado: ${cleanedCount} entradas expiradas eliminadas`);
        }
    }

    isCacheExpired(entry) {
        return (Date.now() - entry.timestamp) > this.config.cacheExpiration;
    }

    async loadSearchIndex() {
        // Cargar índices semánticos existentes
        console.log('Cargando índices semánticos...');
    }

    async saveAccessPatterns() {
        const patternsKey = 'access_patterns_v2';
        const patternsData = Object.fromEntries(this.accessPatterns);
        await this.saveToStorage(patternsKey, patternsData);
    }

    async loadAccessPatterns() {
        const patternsKey = 'access_patterns_v2';
        const stored = await this.getFromStorage(patternsKey);
        if (stored) {
            this.accessPatterns = new Map(Object.entries(stored));
            console.log(`Patrones de acceso cargados: ${this.accessPatterns.size}`);
        }
    }

    markForPreload(cacheKey, probability) {
        // Implementar preload si es necesario
        console.log(`Marcado para preload: ${cacheKey} (${(probability * 100).toFixed(1)}%)`);
    }

    updatePredictionModel(pattern, probability) {
        // Actualizar modelo de predicción con nuevos datos
        // Esta sería la base para un modelo más sofisticado
    }

    updateAccessPattern(cacheKey, url, title, action) {
        // Actualizar patrón de acceso para ML
        const domain = new URL(url).hostname;
        const patternKey = `${domain}_${action}`;
        
        let pattern = this.accessPatterns.get(patternKey) || {
            accesses: [],
            totalAccesses: 0
        };
        
        pattern.accesses.push({
            timestamp: Date.now(),
            cacheKey: cacheKey,
            url: url,
            title: title
        });
        
        pattern.totalAccesses++;
        this.accessPatterns.set(patternKey, pattern);
    }
}

// Export
if (typeof window !== 'undefined') {
    window.AICacheManagerV2 = AICacheManagerV2;
}