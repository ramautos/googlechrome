/**
 * APP CLOUDE CRM - Supabase Configuration & Client
 * Chrome Extension Database Integration
 */

// =============================================
// SUPABASE CONFIGURATION
// =============================================

const SUPABASE_CONFIG = {
    url: 'https://your-project.supabase.co',
    anonKey: 'your-anon-key-here',
    
    // Chrome Extension specific settings
    storage: {
        type: 'chrome', // Use Chrome storage API
        prefix: 'app_cloude_crm_'
    },
    
    // Performance settings
    cache: {
        enabled: true,
        ttl: 300000, // 5 minutes
        maxSize: 100
    },
    
    // RLS settings
    auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false
    }
};

// =============================================
// DATABASE CLIENT
// =============================================

class SupabaseClient {
    constructor(config = SUPABASE_CONFIG) {
        this.config = config;
        this.cache = new Map();
        this.organizationId = null;
        this.userId = null;
        this.initialized = false;
    }

    async init() {
        try {
            // Initialize Supabase client (would use actual Supabase JS client)
            console.log('Initializing Supabase client...');
            
            // Get stored auth data
            const authData = await this.getStorageData(['supabase_auth', 'organization_id', 'user_id']);
            
            if (authData.organization_id && authData.user_id) {
                this.organizationId = authData.organization_id;
                this.userId = authData.user_id;
            }
            
            this.initialized = true;
            console.log('Supabase client initialized successfully');
            
        } catch (error) {
            console.error('Error initializing Supabase client:', error);
            throw error;
        }
    }

    // =============================================
    // AUTHENTICATION
    // =============================================

    async authenticate(email, organizationId) {
        try {
            // In real implementation, would use Supabase auth
            const mockUser = {
                id: 'user-' + Date.now(),
                email: email,
                organization_id: organizationId
            };

            this.userId = mockUser.id;
            this.organizationId = organizationId;

            // Store auth data
            await this.setStorageData({
                supabase_auth: mockUser,
                organization_id: organizationId,
                user_id: mockUser.id
            });

            return { success: true, user: mockUser };

        } catch (error) {
            console.error('Authentication error:', error);
            return { success: false, error: error.message };
        }
    }

    async logout() {
        try {
            this.userId = null;
            this.organizationId = null;
            this.cache.clear();

            await this.removeStorageData(['supabase_auth', 'organization_id', 'user_id']);
            
            return { success: true };

        } catch (error) {
            console.error('Logout error:', error);
            return { success: false, error: error.message };
        }
    }

    // =============================================
    // AI ANALYSES
    // =============================================

    async saveAnalysis(analysisData) {
        if (!this.initialized) await this.init();

        try {
            const analysis = {
                id: 'analysis-' + Date.now(),
                organization_id: this.organizationId,
                user_id: this.userId,
                analysis_type: analysisData.accion,
                source_url: analysisData.url_completa,
                source_title: analysisData.titulo_pagina,
                input_data: analysisData,
                analysis_result: analysisData.result,
                confidence_score: analysisData.confidence || null,
                processing_time_ms: analysisData.processing_time || null,
                status: 'completed',
                created_at: new Date().toISOString()
            };

            // In real implementation, would insert into Supabase
            console.log('Saving analysis to database:', analysis);

            // Store locally for Chrome extension
            const analyses = await this.getStorageData(['recent_analyses']) || [];
            analyses.recent_analyses = analyses.recent_analyses || [];
            analyses.recent_analyses.unshift(analysis);

            // Keep only last 50 analyses
            if (analyses.recent_analyses.length > 50) {
                analyses.recent_analyses = analyses.recent_analyses.slice(0, 50);
            }

            await this.setStorageData(analyses);

            return { success: true, data: analysis };

        } catch (error) {
            console.error('Error saving analysis:', error);
            return { success: false, error: error.message };
        }
    }

    async getRecentAnalyses(limit = 10) {
        if (!this.initialized) await this.init();

        try {
            const data = await this.getStorageData(['recent_analyses']);
            const analyses = data.recent_analyses || [];
            
            return { 
                success: true, 
                data: analyses.slice(0, limit)
            };

        } catch (error) {
            console.error('Error fetching analyses:', error);
            return { success: false, error: error.message };
        }
    }

    // =============================================
    // AI CACHE MANAGEMENT
    // =============================================

    async findCachedAnalysis(url, title, analysisType) {
        if (!this.initialized) await this.init();

        try {
            const cacheKey = this.generateCacheKey(url, title, analysisType);
            
            // Check memory cache first
            if (this.cache.has(cacheKey)) {
                const cached = this.cache.get(cacheKey);
                if (cached.expires_at > Date.now()) {
                    console.log('Found analysis in memory cache');
                    return { 
                        success: true, 
                        data: cached.result,
                        similarity: cached.similarity || 1.0,
                        fromCache: true 
                    };
                } else {
                    this.cache.delete(cacheKey);
                }
            }

            // Check Chrome storage cache
            const cacheData = await this.getStorageData(['ai_cache']);
            const cache = cacheData.ai_cache || {};

            if (cache[cacheKey]) {
                const cached = cache[cacheKey];
                if (new Date(cached.expires_at) > new Date()) {
                    console.log('Found analysis in storage cache');
                    
                    // Update memory cache
                    this.cache.set(cacheKey, {
                        result: cached.cached_result,
                        expires_at: new Date(cached.expires_at).getTime(),
                        similarity: cached.source_similarity
                    });

                    return { 
                        success: true, 
                        data: cached.cached_result,
                        similarity: cached.source_similarity || 1.0,
                        fromCache: true 
                    };
                }
            }

            // Try fuzzy matching for similar URLs
            const similarCache = await this.findSimilarCache(url, title, analysisType);
            if (similarCache.success && similarCache.similarity > 0.85) {
                return similarCache;
            }

            return { success: false, message: 'No cached analysis found' };

        } catch (error) {
            console.error('Error checking cache:', error);
            return { success: false, error: error.message };
        }
    }

    async saveToCache(url, title, analysisType, result, ttl = 7 * 24 * 60 * 60 * 1000) {
        if (!this.initialized) await this.init();

        try {
            const cacheKey = this.generateCacheKey(url, title, analysisType);
            const expiresAt = new Date(Date.now() + ttl);

            const cacheEntry = {
                organization_id: this.organizationId,
                cache_key: cacheKey,
                input_hash: this.hashString(JSON.stringify({ url, title, analysisType })),
                analysis_type: analysisType,
                source_similarity: 1.0,
                cached_result: result,
                hit_count: 1,
                expires_at: expiresAt.toISOString(),
                created_at: new Date().toISOString()
            };

            // Save to memory cache
            this.cache.set(cacheKey, {
                result: result,
                expires_at: expiresAt.getTime(),
                similarity: 1.0
            });

            // Save to Chrome storage
            const cacheData = await this.getStorageData(['ai_cache']);
            const cache = cacheData.ai_cache || {};
            cache[cacheKey] = cacheEntry;

            // Cleanup old entries (keep last 100)
            const cacheEntries = Object.entries(cache);
            if (cacheEntries.length > 100) {
                const sorted = cacheEntries.sort((a, b) => 
                    new Date(b[1].created_at) - new Date(a[1].created_at)
                );
                const toKeep = sorted.slice(0, 100);
                cacheData.ai_cache = Object.fromEntries(toKeep);
            } else {
                cacheData.ai_cache = cache;
            }

            await this.setStorageData(cacheData);

            console.log('Analysis saved to cache:', cacheKey);
            return { success: true };

        } catch (error) {
            console.error('Error saving to cache:', error);
            return { success: false, error: error.message };
        }
    }

    async findSimilarCache(url, title, analysisType, threshold = 0.7) {
        try {
            const cacheData = await this.getStorageData(['ai_cache']);
            const cache = cacheData.ai_cache || {};

            let bestMatch = null;
            let bestSimilarity = 0;

            for (const [key, entry] of Object.entries(cache)) {
                if (entry.analysis_type !== analysisType) continue;
                if (new Date(entry.expires_at) <= new Date()) continue;

                const similarity = this.calculateSimilarity(url, entry.cache_key);
                if (similarity > threshold && similarity > bestSimilarity) {
                    bestMatch = entry;
                    bestSimilarity = similarity;
                }
            }

            if (bestMatch) {
                console.log('Found similar cached analysis:', bestSimilarity);
                return {
                    success: true,
                    data: bestMatch.cached_result,
                    similarity: bestSimilarity,
                    fromCache: true
                };
            }

            return { success: false, message: 'No similar cache found' };

        } catch (error) {
            console.error('Error finding similar cache:', error);
            return { success: false, error: error.message };
        }
    }

    // =============================================
    // WHATSAPP INTEGRATION
    // =============================================

    async saveWhatsAppMessage(messageData) {
        if (!this.initialized) await this.init();

        try {
            // Find or create conversation
            const conversation = await this.findOrCreateConversation(
                messageData.instanceId,
                messageData.from,
                messageData.fromName
            );

            const message = {
                id: 'msg-' + Date.now(),
                organization_id: this.organizationId,
                conversation_id: conversation.id,
                message_id: messageData.messageId,
                direction: messageData.direction || 'inbound',
                message_type: messageData.messageType || 'text',
                content: messageData.body,
                sender_phone: messageData.from,
                sender_name: messageData.fromName,
                timestamp: new Date(messageData.timestamp || Date.now()).toISOString(),
                status: 'received',
                metadata: messageData.metadata || {},
                created_at: new Date().toISOString()
            };

            // Store message
            const messages = await this.getStorageData(['whatsapp_messages']) || {};
            messages.whatsapp_messages = messages.whatsapp_messages || [];
            messages.whatsapp_messages.unshift(message);

            // Keep only last 1000 messages
            if (messages.whatsapp_messages.length > 1000) {
                messages.whatsapp_messages = messages.whatsapp_messages.slice(0, 1000);
            }

            await this.setStorageData(messages);

            console.log('WhatsApp message saved:', message.id);
            return { success: true, data: message };

        } catch (error) {
            console.error('Error saving WhatsApp message:', error);
            return { success: false, error: error.message };
        }
    }

    async findOrCreateConversation(instanceId, contactPhone, contactName) {
        try {
            const conversations = await this.getStorageData(['whatsapp_conversations']) || {};
            conversations.whatsapp_conversations = conversations.whatsapp_conversations || [];

            // Find existing conversation
            let conversation = conversations.whatsapp_conversations.find(
                c => c.instance_id === instanceId && c.contact_phone === contactPhone
            );

            if (!conversation) {
                // Create new conversation
                conversation = {
                    id: 'conv-' + Date.now(),
                    organization_id: this.organizationId,
                    instance_id: instanceId,
                    contact_phone: contactPhone,
                    contact_name: contactName,
                    conversation_status: 'active',
                    unread_count: 0,
                    tags: [],
                    metadata: {},
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };

                conversations.whatsapp_conversations.unshift(conversation);
                await this.setStorageData(conversations);
            }

            return conversation;

        } catch (error) {
            console.error('Error finding/creating conversation:', error);
            throw error;
        }
    }

    // =============================================
    // ANALYTICS
    // =============================================

    async trackMetric(metricName, value, dimensions = {}) {
        if (!this.initialized) await this.init();

        try {
            const metric = {
                organization_id: this.organizationId,
                metric_name: metricName,
                metric_value: value,
                dimensions: dimensions,
                timestamp: new Date().toISOString()
            };

            const metrics = await this.getStorageData(['realtime_metrics']) || {};
            metrics.realtime_metrics = metrics.realtime_metrics || [];
            metrics.realtime_metrics.unshift(metric);

            // Keep only last 1000 metrics
            if (metrics.realtime_metrics.length > 1000) {
                metrics.realtime_metrics = metrics.realtime_metrics.slice(0, 1000);
            }

            await this.setStorageData(metrics);
            
            console.log('Metric tracked:', metricName, value);
            return { success: true };

        } catch (error) {
            console.error('Error tracking metric:', error);
            return { success: false, error: error.message };
        }
    }

    async getDailyAnalytics(date = new Date().toISOString().split('T')[0]) {
        try {
            const analytics = await this.getStorageData(['daily_analytics']) || {};
            const dailyData = analytics.daily_analytics?.[date] || {
                messages_sent: 0,
                messages_received: 0,
                new_contacts: 0,
                active_conversations: 0,
                analyses_performed: 0,
                opportunities_created: 0,
                opportunities_closed: 0,
                cache_hit_rate: 0.0
            };

            return { success: true, data: dailyData };

        } catch (error) {
            console.error('Error getting daily analytics:', error);
            return { success: false, error: error.message };
        }
    }

    // =============================================
    // UTILITY METHODS
    // =============================================

    generateCacheKey(url, title, analysisType) {
        const combined = `${url}|${title}|${analysisType}|${this.organizationId}`;
        return this.hashString(combined);
    }

    hashString(str) {
        let hash = 0;
        if (str.length === 0) return hash.toString();
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit integer
        }
        return Math.abs(hash).toString(16);
    }

    calculateSimilarity(str1, str2) {
        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;
        
        if (longer.length === 0) return 1.0;
        
        const distance = this.levenshteinDistance(longer, shorter);
        return (longer.length - distance) / longer.length;
    }

    levenshteinDistance(str1, str2) {
        const matrix = Array(str2.length + 1).fill(null).map(() => 
            Array(str1.length + 1).fill(null)
        );

        for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
        for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;

        for (let j = 1; j <= str2.length; j++) {
            for (let i = 1; i <= str1.length; i++) {
                const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
                matrix[j][i] = Math.min(
                    matrix[j][i - 1] + 1,
                    matrix[j - 1][i] + 1,
                    matrix[j - 1][i - 1] + indicator
                );
            }
        }

        return matrix[str2.length][str1.length];
    }

    // Chrome Storage API wrappers
    async getStorageData(keys) {
        return new Promise((resolve) => {
            chrome.storage.local.get(keys, resolve);
        });
    }

    async setStorageData(data) {
        return new Promise((resolve) => {
            chrome.storage.local.set(data, resolve);
        });
    }

    async removeStorageData(keys) {
        return new Promise((resolve) => {
            chrome.storage.local.remove(keys, resolve);
        });
    }

    async clearStorage() {
        return new Promise((resolve) => {
            chrome.storage.local.clear(resolve);
        });
    }
}

// =============================================
// GLOBAL INSTANCE
// =============================================

// Create global instance for Chrome extension
const supabaseClient = new SupabaseClient();

// Initialize on extension startup
if (typeof chrome !== 'undefined' && chrome.runtime) {
    chrome.runtime.onStartup.addListener(() => {
        supabaseClient.init();
    });
    
    chrome.runtime.onInstalled.addListener(() => {
        supabaseClient.init();
    });
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SupabaseClient, supabaseClient, SUPABASE_CONFIG };
} else {
    window.SupabaseClient = SupabaseClient;
    window.supabaseClient = supabaseClient;
    window.SUPABASE_CONFIG = SUPABASE_CONFIG;
}