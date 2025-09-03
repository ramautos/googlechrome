// AI Cache Manager - Sistema inteligente de cache para respuestas AI
// Optimiza performance y reduce costos de API

class AICacheManager {
    constructor() {
        this.cachePrefix = 'ai_cache_';
        this.maxCacheSize = 50; // Máximo 50 entradas
        this.cacheExpiration = 24 * 60 * 60 * 1000; // 24 horas
        this.similarityThreshold = 0.85; // 85% similaridad para usar cache
        this.init();
    }

    async init() {
        // Limpiar cache expirado al inicializar
        await this.cleanExpiredCache();
        console.log('AI Cache Manager inicializado');
    }

    /**
     * Genera una clave de cache basada en el contenido y contexto
     */
    generateCacheKey(url, title, action, content = '') {
        // Normalizar URL (remover parámetros dinámicos)
        const normalizedUrl = this.normalizeUrl(url);
        
        // Crear hash del contenido si está disponible
        const contentHash = this.simpleHash(content);
        
        // Combinar elementos para crear clave única
        const keyData = {
            url: normalizedUrl,
            title: title?.toLowerCase().trim(),
            action: action,
            contentHash: contentHash
        };
        
        return this.cachePrefix + this.simpleHash(JSON.stringify(keyData));
    }

    /**
     * Buscar en cache por similaridad de contenido
     */
    async findSimilarCache(url, title, action, content = '') {
        try {
            const allCacheKeys = await this.getAllCacheKeys();
            const currentContext = this.extractContext(url, title, content);
            
            for (const cacheKey of allCacheKeys) {
                const cached = await this.getFromStorage(cacheKey);
                if (!cached || this.isCacheExpired(cached)) continue;
                
                const cachedContext = cached.context;
                const similarity = this.calculateSimilarity(currentContext, cachedContext);
                
                if (similarity >= this.similarityThreshold && cached.action === action) {
                    console.log(`Cache similar encontrado: ${similarity.toFixed(2)} similaridad`);
                    
                    // Actualizar timestamp de último uso
                    cached.lastUsed = Date.now();
                    await this.saveToStorage(cacheKey, cached);
                    
                    return {
                        data: cached.data,
                        similarity: similarity,
                        cacheKey: cacheKey,
                        fromCache: true
                    };
                }
            }
            
            return null;
        } catch (error) {
            console.error('Error buscando cache similar:', error);
            return null;
        }
    }

    /**
     * Guardar respuesta en cache
     */
    async saveToCache(url, title, action, data, content = '') {
        try {
            const cacheKey = this.generateCacheKey(url, title, action, content);
            const context = this.extractContext(url, title, content);
            
            const cacheEntry = {
                data: data,
                action: action,
                context: context,
                timestamp: Date.now(),
                lastUsed: Date.now(),
                url: url,
                title: title
            };
            
            await this.saveToStorage(cacheKey, cacheEntry);
            
            // Gestionar tamaño del cache
            await this.manageCacheSize();
            
            console.log('Respuesta guardada en cache:', cacheKey);
            return cacheKey;
        } catch (error) {
            console.error('Error guardando en cache:', error);
            return null;
        }
    }

    /**
     * Extraer contexto relevante para comparación
     */
    extractContext(url, title, content) {
        // Extraer dominio y path principal
        const urlObj = new URL(url);
        const domain = urlObj.hostname;
        const mainPath = urlObj.pathname.split('/').slice(0, 3).join('/');
        
        // Palabras clave del título
        const titleWords = this.extractKeywords(title);
        
        // Palabras clave del contenido (si está disponible)
        const contentWords = content ? this.extractKeywords(content) : [];
        
        return {
            domain: domain,
            path: mainPath,
            titleWords: titleWords,
            contentWords: contentWords.slice(0, 20), // Limitar para performance
            language: this.detectLanguage(title + ' ' + content)
        };
    }

    /**
     * Calcular similaridad entre contextos
     */
    calculateSimilarity(context1, context2) {
        let similarity = 0;
        let factors = 0;
        
        // Similaridad de dominio (peso alto)
        if (context1.domain === context2.domain) {
            similarity += 0.4;
        } else if (this.areSimilarDomains(context1.domain, context2.domain)) {
            similarity += 0.2;
        }
        factors += 0.4;
        
        // Similaridad de path (peso medio)
        const pathSimilarity = this.stringsSimilarity(context1.path, context2.path);
        similarity += pathSimilarity * 0.2;
        factors += 0.2;
        
        // Similaridad de palabras del título (peso medio)
        const titleSimilarity = this.keywordsSimilarity(context1.titleWords, context2.titleWords);
        similarity += titleSimilarity * 0.25;
        factors += 0.25;
        
        // Similaridad de contenido (peso bajo si no hay contenido)
        const contentSimilarity = this.keywordsSimilarity(context1.contentWords, context2.contentWords);
        similarity += contentSimilarity * 0.15;
        factors += 0.15;
        
        return factors > 0 ? similarity / factors : 0;
    }

    /**
     * Gestionar tamaño del cache eliminando entradas menos usadas
     */
    async manageCacheSize() {
        try {
            const allKeys = await this.getAllCacheKeys();
            
            if (allKeys.length <= this.maxCacheSize) return;
            
            // Obtener todos los entries con sus timestamps
            const entries = [];
            for (const key of allKeys) {
                const entry = await this.getFromStorage(key);
                if (entry) {
                    entries.push({ key, lastUsed: entry.lastUsed || entry.timestamp });
                }
            }
            
            // Ordenar por último uso (menos reciente primero)
            entries.sort((a, b) => a.lastUsed - b.lastUsed);
            
            // Eliminar las entradas más antiguas
            const toRemove = entries.slice(0, entries.length - this.maxCacheSize);
            for (const entry of toRemove) {
                await this.removeFromStorage(entry.key);
                console.log('Cache entry eliminada por límite de tamaño:', entry.key);
            }
            
        } catch (error) {
            console.error('Error gestionando tamaño de cache:', error);
        }
    }

    /**
     * Limpiar cache expirado
     */
    async cleanExpiredCache() {
        try {
            const allKeys = await this.getAllCacheKeys();
            const now = Date.now();
            
            for (const key of allKeys) {
                const entry = await this.getFromStorage(key);
                if (entry && this.isCacheExpired(entry)) {
                    await this.removeFromStorage(key);
                    console.log('Cache entry expirada eliminada:', key);
                }
            }
        } catch (error) {
            console.error('Error limpiando cache expirado:', error);
        }
    }

    /**
     * Verificar si una entrada de cache ha expirado
     */
    isCacheExpired(entry) {
        return (Date.now() - entry.timestamp) > this.cacheExpiration;
    }

    /**
     * Obtener estadísticas del cache
     */
    async getCacheStats() {
        try {
            const allKeys = await this.getAllCacheKeys();
            const entries = [];
            
            for (const key of allKeys) {
                const entry = await this.getFromStorage(key);
                if (entry) entries.push(entry);
            }
            
            const totalSize = entries.length;
            const expired = entries.filter(e => this.isCacheExpired(e)).length;
            const byAction = entries.reduce((acc, entry) => {
                acc[entry.action] = (acc[entry.action] || 0) + 1;
                return acc;
            }, {});
            
            return {
                totalEntries: totalSize,
                expiredEntries: expired,
                validEntries: totalSize - expired,
                entriesByAction: byAction,
                cacheHitRate: this.calculateHitRate()
            };
        } catch (error) {
            console.error('Error obteniendo estadísticas de cache:', error);
            return null;
        }
    }

    // Utility methods
    normalizeUrl(url) {
        try {
            const urlObj = new URL(url);
            // Remover parámetros comunes de tracking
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
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash).toString(36);
    }

    extractKeywords(text) {
        if (!text) return [];
        
        return text
            .toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter(word => word.length > 3)
            .filter(word => !this.isStopWord(word))
            .slice(0, 15); // Limitar cantidad
    }

    isStopWord(word) {
        const stopWords = ['este', 'esta', 'estas', 'estos', 'para', 'con', 'por', 'en', 'de', 'la', 'el', 'y', 'a', 'que', 'se', 'del', 'es', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
        return stopWords.includes(word);
    }

    detectLanguage(text) {
        if (!text) return 'unknown';
        
        const spanishWords = ['que', 'de', 'la', 'el', 'y', 'es', 'en', 'un', 'con', 'para', 'por'];
        const englishWords = ['the', 'and', 'or', 'of', 'to', 'in', 'for', 'with', 'on', 'at'];
        
        const words = text.toLowerCase().split(/\s+/);
        const spanishCount = words.filter(w => spanishWords.includes(w)).length;
        const englishCount = words.filter(w => englishWords.includes(w)).length;
        
        if (spanishCount > englishCount) return 'es';
        if (englishCount > spanishCount) return 'en';
        return 'unknown';
    }

    stringsSimilarity(str1, str2) {
        if (!str1 || !str2) return 0;
        if (str1 === str2) return 1;
        
        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;
        
        if (longer.length === 0) return 1;
        
        const distance = this.levenshteinDistance(longer, shorter);
        return (longer.length - distance) / longer.length;
    }

    levenshteinDistance(str1, str2) {
        const matrix = [];
        
        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }
        
        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }
        
        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }
        
        return matrix[str2.length][str1.length];
    }

    keywordsSimilarity(keywords1, keywords2) {
        if (!keywords1.length && !keywords2.length) return 1;
        if (!keywords1.length || !keywords2.length) return 0;
        
        const intersection = keywords1.filter(w => keywords2.includes(w));
        const union = [...new Set([...keywords1, ...keywords2])];
        
        return intersection.length / union.length;
    }

    areSimilarDomains(domain1, domain2) {
        // Detectar subdominios del mismo dominio
        const parts1 = domain1.split('.').reverse();
        const parts2 = domain2.split('.').reverse();
        
        return parts1[0] === parts2[0] && parts1[1] === parts2[1];
    }

    calculateHitRate() {
        // Placeholder - implementar tracking de hit rate
        return this.hitRate || 0;
    }

    // Storage methods (wrapper around chrome.storage.local)
    async getAllCacheKeys() {
        return new Promise((resolve) => {
            chrome.storage.local.get(null, (items) => {
                const cacheKeys = Object.keys(items).filter(key => key.startsWith(this.cachePrefix));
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
}

// Export para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AICacheManager;
} else if (typeof window !== 'undefined') {
    window.AICacheManager = AICacheManager;
}