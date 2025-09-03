/**
 * Conversational Memory System
 * Advanced memory management for personalized RAG interactions
 * 
 * @author Ray Alvarado
 * @version 1.0.0
 */

class ConversationalMemory {
    constructor(config = {}) {
        this.config = {
            conversationWindow: config.conversationWindow || 10,
            maxMemorySize: config.maxMemorySize || 50000, // characters
            persistenceStrategy: config.persistenceStrategy || 'chrome-storage',
            summarizationThreshold: config.summarizationThreshold || 0.8,
            memoryDecayRate: config.memoryDecayRate || 0.1,
            maxUserProfiles: config.maxUserProfiles || 100
        };
        
        this.currentConversation = [];
        this.longTermMemory = new Map();
        this.userProfile = null;
        this.contextMemory = new Map();
        this.temporalMemory = new TemporalMemory();
        this.semanticMemory = new SemanticMemory();
        
        this.storageKey = 'rag_conversational_memory';
        this.profileKey = 'rag_user_profile';
        
        this.initialize();
    }
    
    async initialize() {
        try {
            console.log('🧠 Initializing Conversational Memory...');
            
            // Load existing memory from storage
            await this.loadMemoryFromStorage();
            
            // Initialize user profile if it doesn't exist
            if (!this.userProfile) {
                this.userProfile = this.createDefaultUserProfile();
            }
            
            console.log('✅ Conversational Memory initialized');
            
        } catch (error) {
            console.error('❌ Failed to initialize Conversational Memory:', error);
            throw error;
        }
    }
    
    /**
     * Add a new interaction to the conversation memory
     * @param {Object} interaction - The interaction data
     */
    async addInteraction(interaction) {
        try {
            const enhancedInteraction = {
                id: this.generateInteractionId(),
                timestamp: Date.now(),
                query: interaction.query,
                response: interaction.response,
                context: interaction.context || '',
                metadata: {
                    tokensUsed: interaction.metadata?.tokensUsed || 0,
                    retrievedDocs: interaction.metadata?.retrievedDocs || 0,
                    responseTime: interaction.metadata?.responseTime || 0,
                    sentiment: this.analyzeSentiment(interaction.query),
                    intent: this.classifyIntent(interaction.query),
                    entities: this.extractEntities(interaction.query)
                },
                feedback: null,
                importance: this.calculateImportance(interaction)
            };
            
            // Add to current conversation
            this.currentConversation.push(enhancedInteraction);
            
            // Maintain conversation window size
            if (this.currentConversation.length > this.config.conversationWindow) {
                const oldInteraction = this.currentConversation.shift();
                await this.archiveInteraction(oldInteraction);
            }
            
            // Update user profile
            await this.updateUserProfile(enhancedInteraction);
            
            // Update temporal and semantic memory
            this.temporalMemory.addInteraction(enhancedInteraction);
            this.semanticMemory.addInteraction(enhancedInteraction);
            
            // Persist to storage
            await this.saveMemoryToStorage();
            
            console.log(`💭 Added interaction to memory (${this.currentConversation.length} in window)`);
            
        } catch (error) {
            console.error('❌ Error adding interaction to memory:', error);
            throw error;
        }
    }
    
    /**
     * Get recent conversation history
     * @param {number} limit - Number of interactions to retrieve
     */
    async getRecentConversation(limit = null) {
        const actualLimit = limit || this.config.conversationWindow;
        return this.currentConversation
            .slice(-actualLimit)
            .map(interaction => ({
                query: interaction.query,
                response: interaction.response,
                timestamp: interaction.timestamp,
                metadata: interaction.metadata
            }));
    }
    
    /**
     * Search conversation history
     * @param {string} query - Search query
     * @param {Object} options - Search options
     */
    async searchConversationHistory(query, options = {}) {
        try {
            const results = [];
            const queryLower = query.toLowerCase();
            
            // Search current conversation
            for (const interaction of this.currentConversation) {
                if (this.matchesQuery(interaction, queryLower)) {
                    results.push({
                        ...interaction,
                        relevanceScore: this.calculateRelevanceScore(interaction, query),
                        source: 'current'
                    });
                }
            }
            
            // Search long-term memory
            for (const [key, memories] of this.longTermMemory.entries()) {
                for (const memory of memories) {
                    if (this.matchesQuery(memory, queryLower)) {
                        results.push({
                            ...memory,
                            relevanceScore: this.calculateRelevanceScore(memory, query),
                            source: 'longterm'
                        });
                    }
                }
            }
            
            // Sort by relevance and recency
            results.sort((a, b) => {
                const relevanceDiff = b.relevanceScore - a.relevanceScore;
                if (Math.abs(relevanceDiff) < 0.1) {
                    return b.timestamp - a.timestamp; // More recent first
                }
                return relevanceDiff;
            });
            
            return results.slice(0, options.limit || 10);
            
        } catch (error) {
            console.error('❌ Error searching conversation history:', error);
            return [];
        }
    }
    
    /**
     * Update user preferences and personalization data
     * @param {Object} preferences - User preferences
     */
    async updateUserPreferences(preferences) {
        try {
            if (!this.userProfile) {
                this.userProfile = this.createDefaultUserProfile();
            }
            
            // Update preferences
            this.userProfile.preferences = {
                ...this.userProfile.preferences,
                ...preferences
            };
            
            // Update metadata
            this.userProfile.lastUpdated = Date.now();
            this.userProfile.version++;
            
            // Save to storage
            await this.saveUserProfile();
            
            console.log('✅ User preferences updated');
            
        } catch (error) {
            console.error('❌ Error updating user preferences:', error);
            throw error;
        }
    }
    
    /**
     * Get personalized context for the user
     */
    getPersonalizedContext() {
        if (!this.userProfile) {
            return {};
        }
        
        return {
            preferences: this.userProfile.preferences,
            interests: this.userProfile.interests,
            frequentTopics: this.getFrequentTopics(),
            communicationStyle: this.userProfile.communicationStyle,
            expertiseAreas: this.userProfile.expertiseAreas,
            personalityTraits: this.userProfile.personalityTraits
        };
    }
    
    /**
     * Update user context based on current page/domain
     * @param {string} url - Current page URL
     * @param {string} content - Page content summary
     */
    async updateUserContext(url, content) {
        try {
            const domain = this.extractDomain(url);
            const contextKey = `context_${domain}`;
            
            // Get or create context for this domain
            let domainContext = this.contextMemory.get(contextKey) || {
                domain,
                visitCount: 0,
                firstVisit: Date.now(),
                lastVisit: Date.now(),
                interests: [],
                contentSummaries: [],
                interactionHistory: []
            };
            
            // Update context
            domainContext.visitCount++;
            domainContext.lastVisit = Date.now();
            domainContext.contentSummaries.push({
                content: content.substring(0, 500),
                timestamp: Date.now(),
                url
            });
            
            // Limit stored summaries
            if (domainContext.contentSummaries.length > 10) {
                domainContext.contentSummaries = domainContext.contentSummaries.slice(-10);
            }
            
            // Extract and update interests
            const interests = this.extractInterestsFromContent(content);
            domainContext.interests = this.mergeInterests(domainContext.interests, interests);
            
            // Store updated context
            this.contextMemory.set(contextKey, domainContext);
            
            // Update global user profile
            await this.updateUserInterests(interests);
            
            console.log(`📍 Updated context for domain: ${domain}`);
            
        } catch (error) {
            console.error('❌ Error updating user context:', error);
        }
    }
    
    /**
     * Get context for current domain/session
     * @param {string} url - Current URL
     */
    getUserContext(url) {
        const domain = this.extractDomain(url);
        const contextKey = `context_${domain}`;
        
        return this.contextMemory.get(contextKey) || null;
    }
    
    /**
     * Archive old interactions to long-term memory
     * @param {Object} interaction - Interaction to archive
     */
    async archiveInteraction(interaction) {
        try {
            const archiveKey = this.getArchiveKey(interaction.timestamp);
            
            if (!this.longTermMemory.has(archiveKey)) {
                this.longTermMemory.set(archiveKey, []);
            }
            
            // Add to archive
            this.longTermMemory.get(archiveKey).push({
                ...interaction,
                archived: true,
                archiveTimestamp: Date.now()
            });
            
            // Apply memory decay
            interaction.importance *= (1 - this.config.memoryDecayRate);
            
            console.log(`📚 Archived interaction to long-term memory: ${archiveKey}`);
            
        } catch (error) {
            console.error('❌ Error archiving interaction:', error);
        }
    }
    
    /**
     * Clear conversation memory
     * @param {Object} options - Clear options
     */
    async clear(options = {}) {
        try {
            if (options.currentConversation !== false) {
                this.currentConversation = [];
            }
            
            if (options.longTermMemory !== false) {
                this.longTermMemory.clear();
            }
            
            if (options.contextMemory !== false) {
                this.contextMemory.clear();
            }
            
            if (options.userProfile !== false) {
                this.userProfile = this.createDefaultUserProfile();
            }
            
            // Clear temporal and semantic memory
            if (options.temporalMemory !== false) {
                this.temporalMemory.clear();
            }
            
            if (options.semanticMemory !== false) {
                this.semanticMemory.clear();
            }
            
            // Save cleared state
            await this.saveMemoryToStorage();
            await this.saveUserProfile();
            
            console.log('✅ Conversational memory cleared');
            
        } catch (error) {
            console.error('❌ Error clearing memory:', error);
            throw error;
        }
    }
    
    /**
     * Get memory statistics
     */
    getMemoryStats() {
        return {
            currentConversationSize: this.currentConversation.length,
            longTermMemorySize: Array.from(this.longTermMemory.values()).reduce((sum, arr) => sum + arr.length, 0),
            contextMemorySize: this.contextMemory.size,
            totalMemoryUsage: this.calculateMemoryUsage(),
            userProfileVersion: this.userProfile?.version || 0,
            temporalMemorySize: this.temporalMemory.getSize(),
            semanticMemorySize: this.semanticMemory.getSize()
        };
    }
    
    getSize() {
        return this.calculateMemoryUsage();
    }
    
    // Helper methods
    generateInteractionId() {
        return `interaction_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    
    calculateImportance(interaction) {
        let importance = 0.5; // Base importance
        
        // Boost importance based on response length
        importance += Math.min(0.3, interaction.response.length / 1000);
        
        // Boost importance based on context relevance
        if (interaction.context && interaction.context.length > 0) {
            importance += 0.1;
        }
        
        // Boost importance based on user feedback (if available)
        if (interaction.feedback && interaction.feedback.rating > 3) {
            importance += 0.2;
        }
        
        return Math.min(1.0, importance);
    }
    
    analyzeSentiment(text) {
        const positiveWords = ['good', 'great', 'excellent', 'amazing', 'love', 'perfect', 'wonderful'];
        const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'horrible', 'worst'];
        
        const words = text.toLowerCase().split(/\s+/);
        let positiveCount = 0;
        let negativeCount = 0;
        
        for (const word of words) {
            if (positiveWords.includes(word)) positiveCount++;
            if (negativeWords.includes(word)) negativeCount++;
        }
        
        if (positiveCount > negativeCount) return 'positive';
        if (negativeCount > positiveCount) return 'negative';
        return 'neutral';
    }
    
    classifyIntent(query) {
        const intents = {
            search: ['find', 'search', 'look for', 'show me'],
            analyze: ['analyze', 'examine', 'review', 'summarize'],
            compare: ['compare', 'versus', 'vs', 'difference'],
            explain: ['explain', 'how', 'why', 'what is'],
            generate: ['create', 'generate', 'make', 'write']
        };
        
        const queryLower = query.toLowerCase();
        
        for (const [intent, keywords] of Object.entries(intents)) {
            if (keywords.some(keyword => queryLower.includes(keyword))) {
                return intent;
            }
        }
        
        return 'unknown';
    }
    
    extractEntities(text) {
        const entities = {
            emails: text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g) || [],
            urls: text.match(/https?:\/\/[^\s]+/g) || [],
            mentions: text.match(/@\w+/g) || [],
            numbers: text.match(/\b\d+\b/g) || []
        };
        
        return entities;
    }
    
    matchesQuery(interaction, queryLower) {
        return (
            interaction.query.toLowerCase().includes(queryLower) ||
            interaction.response.toLowerCase().includes(queryLower) ||
            (interaction.context && interaction.context.toLowerCase().includes(queryLower))
        );
    }
    
    calculateRelevanceScore(interaction, query) {
        let score = 0;
        const queryWords = query.toLowerCase().split(/\s+/);
        const interactionText = `${interaction.query} ${interaction.response}`.toLowerCase();
        
        // Word matching score
        const matchingWords = queryWords.filter(word => interactionText.includes(word));
        score += matchingWords.length / queryWords.length * 0.7;
        
        // Recency score
        const ageInDays = (Date.now() - interaction.timestamp) / (1000 * 60 * 60 * 24);
        score += Math.max(0, (7 - ageInDays) / 7) * 0.2;
        
        // Importance score
        score += interaction.importance * 0.1;
        
        return Math.min(1.0, score);
    }
    
    createDefaultUserProfile() {
        return {
            id: `user_${Date.now()}`,
            version: 1,
            created: Date.now(),
            lastUpdated: Date.now(),
            preferences: {
                responseLength: 'medium',
                language: 'en',
                includeSourceLinks: true,
                summarizationStyle: 'bullet-points'
            },
            interests: [],
            frequentTopics: {},
            communicationStyle: 'professional',
            expertiseAreas: [],
            personalityTraits: {
                curiosity: 0.5,
                analyticalThinking: 0.5,
                creativeness: 0.5
            },
            interactionStats: {
                totalInteractions: 0,
                averageSessionLength: 0,
                preferredIntents: {}
            }
        };
    }
    
    async updateUserProfile(interaction) {
        if (!this.userProfile) {
            this.userProfile = this.createDefaultUserProfile();
        }
        
        // Update interaction stats
        this.userProfile.interactionStats.totalInteractions++;
        
        // Update preferred intents
        const intent = interaction.metadata.intent;
        if (intent) {
            this.userProfile.interactionStats.preferredIntents[intent] = 
                (this.userProfile.interactionStats.preferredIntents[intent] || 0) + 1;
        }
        
        // Update personality traits based on interaction patterns
        this.updatePersonalityTraits(interaction);
        
        this.userProfile.lastUpdated = Date.now();
    }
    
    updatePersonalityTraits(interaction) {
        // Analyze query complexity for analytical thinking
        const queryComplexity = interaction.query.split(' ').length;
        if (queryComplexity > 15) {
            this.userProfile.personalityTraits.analyticalThinking = 
                Math.min(1.0, this.userProfile.personalityTraits.analyticalThinking + 0.05);
        }
        
        // Analyze for creativity based on intent
        if (interaction.metadata.intent === 'generate') {
            this.userProfile.personalityTraits.creativeness = 
                Math.min(1.0, this.userProfile.personalityTraits.creativeness + 0.05);
        }
        
        // Analyze for curiosity based on question patterns
        if (interaction.query.includes('?') || interaction.metadata.intent === 'explain') {
            this.userProfile.personalityTraits.curiosity = 
                Math.min(1.0, this.userProfile.personalityTraits.curiosity + 0.05);
        }
    }
    
    getFrequentTopics() {
        const topics = {};
        
        for (const interaction of this.currentConversation) {
            const words = interaction.query.toLowerCase().split(/\s+/);
            for (const word of words) {
                if (word.length > 3) {
                    topics[word] = (topics[word] || 0) + 1;
                }
            }
        }
        
        return Object.entries(topics)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .reduce((obj, [word, count]) => ({ ...obj, [word]: count }), {});
    }
    
    extractDomain(url) {
        try {
            return new URL(url).hostname;
        } catch {
            return 'unknown';
        }
    }
    
    extractInterestsFromContent(content) {
        const interests = [];
        const keywords = content.toLowerCase().match(/\b\w{4,}\b/g) || [];
        
        // Simple keyword frequency analysis
        const frequency = {};
        for (const keyword of keywords) {
            frequency[keyword] = (frequency[keyword] || 0) + 1;
        }
        
        // Extract top keywords as interests
        const sortedKeywords = Object.entries(frequency)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
        
        for (const [keyword, count] of sortedKeywords) {
            interests.push({
                keyword,
                confidence: Math.min(1.0, count / keywords.length * 10),
                firstSeen: Date.now()
            });
        }
        
        return interests;
    }
    
    mergeInterests(existingInterests, newInterests) {
        const merged = [...existingInterests];
        
        for (const newInterest of newInterests) {
            const existing = merged.find(i => i.keyword === newInterest.keyword);
            if (existing) {
                existing.confidence = Math.min(1.0, existing.confidence + newInterest.confidence * 0.1);
            } else {
                merged.push(newInterest);
            }
        }
        
        return merged.slice(0, 20); // Limit number of interests
    }
    
    async updateUserInterests(interests) {
        if (!this.userProfile) return;
        
        this.userProfile.interests = this.mergeInterests(this.userProfile.interests, interests);
        await this.saveUserProfile();
    }
    
    getArchiveKey(timestamp) {
        const date = new Date(timestamp);
        return `${date.getFullYear()}_${date.getMonth() + 1}`;
    }
    
    calculateMemoryUsage() {
        let usage = 0;
        
        // Current conversation
        usage += JSON.stringify(this.currentConversation).length;
        
        // Long-term memory
        for (const memories of this.longTermMemory.values()) {
            usage += JSON.stringify(memories).length;
        }
        
        // Context memory
        usage += JSON.stringify([...this.contextMemory.values()]).length;
        
        // User profile
        usage += JSON.stringify(this.userProfile).length;
        
        return usage;
    }
    
    // Storage methods
    async loadMemoryFromStorage() {
        return new Promise((resolve) => {
            if (typeof chrome !== 'undefined' && chrome.storage) {
                chrome.storage.local.get([this.storageKey, this.profileKey], (result) => {
                    const memoryData = result[this.storageKey];
                    const profileData = result[this.profileKey];
                    
                    if (memoryData) {
                        this.currentConversation = memoryData.currentConversation || [];
                        this.longTermMemory = new Map(memoryData.longTermMemory || []);
                        this.contextMemory = new Map(memoryData.contextMemory || []);
                    }
                    
                    if (profileData) {
                        this.userProfile = profileData;
                    }
                    
                    resolve();
                });
            } else {
                // Fallback to localStorage for testing
                try {
                    const memoryData = JSON.parse(localStorage.getItem(this.storageKey) || '{}');
                    const profileData = JSON.parse(localStorage.getItem(this.profileKey) || 'null');
                    
                    if (memoryData.currentConversation) {
                        this.currentConversation = memoryData.currentConversation;
                        this.longTermMemory = new Map(memoryData.longTermMemory || []);
                        this.contextMemory = new Map(memoryData.contextMemory || []);
                    }
                    
                    if (profileData) {
                        this.userProfile = profileData;
                    }
                } catch (error) {
                    console.warn('Could not load memory from localStorage:', error);
                }
                resolve();
            }
        });
    }
    
    async saveMemoryToStorage() {
        return new Promise((resolve, reject) => {
            const data = {
                currentConversation: this.currentConversation,
                longTermMemory: [...this.longTermMemory.entries()],
                contextMemory: [...this.contextMemory.entries()],
                lastSaved: Date.now()
            };
            
            if (typeof chrome !== 'undefined' && chrome.storage) {
                chrome.storage.local.set({ [this.storageKey]: data }, () => {
                    if (chrome.runtime.lastError) {
                        reject(chrome.runtime.lastError);
                    } else {
                        resolve();
                    }
                });
            } else {
                // Fallback to localStorage for testing
                try {
                    localStorage.setItem(this.storageKey, JSON.stringify(data));
                    resolve();
                } catch (error) {
                    reject(error);
                }
            }
        });
    }
    
    async saveUserProfile() {
        return new Promise((resolve, reject) => {
            if (typeof chrome !== 'undefined' && chrome.storage) {
                chrome.storage.local.set({ [this.profileKey]: this.userProfile }, () => {
                    if (chrome.runtime.lastError) {
                        reject(chrome.runtime.lastError);
                    } else {
                        resolve();
                    }
                });
            } else {
                // Fallback to localStorage for testing
                try {
                    localStorage.setItem(this.profileKey, JSON.stringify(this.userProfile));
                    resolve();
                } catch (error) {
                    reject(error);
                }
            }
        });
    }
}

/**
 * Temporal Memory - Manages time-based memory patterns
 */
class TemporalMemory {
    constructor() {
        this.timeSlots = new Map(); // time-slot -> interactions
        this.patterns = new Map(); // pattern -> frequency
    }
    
    addInteraction(interaction) {
        const timeSlot = this.getTimeSlot(interaction.timestamp);
        
        if (!this.timeSlots.has(timeSlot)) {
            this.timeSlots.set(timeSlot, []);
        }
        
        this.timeSlots.get(timeSlot).push(interaction);
        this.updatePatterns(interaction, timeSlot);
    }
    
    getTimeSlot(timestamp) {
        const date = new Date(timestamp);
        const hour = date.getHours();
        
        if (hour >= 6 && hour < 12) return 'morning';
        if (hour >= 12 && hour < 18) return 'afternoon';
        if (hour >= 18 && hour < 22) return 'evening';
        return 'night';
    }
    
    updatePatterns(interaction, timeSlot) {
        const pattern = `${timeSlot}_${interaction.metadata.intent}`;
        this.patterns.set(pattern, (this.patterns.get(pattern) || 0) + 1);
    }
    
    getInteractionsForTimeSlot(timeSlot) {
        return this.timeSlots.get(timeSlot) || [];
    }
    
    getPatterns() {
        return [...this.patterns.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10);
    }
    
    getSize() {
        return Array.from(this.timeSlots.values()).reduce((sum, arr) => sum + arr.length, 0);
    }
    
    clear() {
        this.timeSlots.clear();
        this.patterns.clear();
    }
}

/**
 * Semantic Memory - Manages concept and topic relationships
 */
class SemanticMemory {
    constructor() {
        this.concepts = new Map(); // concept -> related interactions
        this.relationships = new Map(); // concept1_concept2 -> strength
        this.topicClusters = new Map(); // cluster -> concepts
    }
    
    addInteraction(interaction) {
        const concepts = this.extractConcepts(interaction.query);
        
        for (const concept of concepts) {
            if (!this.concepts.has(concept)) {
                this.concepts.set(concept, []);
            }
            this.concepts.get(concept).push(interaction.id);
        }
        
        // Build relationships between concepts
        this.buildConceptRelationships(concepts);
    }
    
    extractConcepts(text) {
        // Simple concept extraction - could be enhanced with NLP
        return text.toLowerCase()
            .replace(/[^\w\s]/g, '')
            .split(/\s+/)
            .filter(word => word.length > 3)
            .slice(0, 5); // Limit concepts per interaction
    }
    
    buildConceptRelationships(concepts) {
        for (let i = 0; i < concepts.length; i++) {
            for (let j = i + 1; j < concepts.length; j++) {
                const key = [concepts[i], concepts[j]].sort().join('_');
                this.relationships.set(key, (this.relationships.get(key) || 0) + 1);
            }
        }
    }
    
    getRelatedConcepts(concept, limit = 5) {
        const related = [];
        
        for (const [key, strength] of this.relationships.entries()) {
            const [concept1, concept2] = key.split('_');
            if (concept1 === concept) {
                related.push({ concept: concept2, strength });
            } else if (concept2 === concept) {
                related.push({ concept: concept1, strength });
            }
        }
        
        return related
            .sort((a, b) => b.strength - a.strength)
            .slice(0, limit);
    }
    
    getSize() {
        return this.concepts.size;
    }
    
    clear() {
        this.concepts.clear();
        this.relationships.clear();
        this.topicClusters.clear();
    }
}

// Export class
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ConversationalMemory;
} else {
    window.ConversationalMemory = ConversationalMemory;
}