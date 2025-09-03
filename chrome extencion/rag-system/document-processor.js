/**
 * Document Processor
 * Advanced content extraction and processing for web pages
 * 
 * @author Ray Alvarado
 * @version 1.0.0
 */

class DocumentProcessor {
    constructor(config = {}) {
        this.config = {
            chunkSize: config.chunkSize || 1000,
            chunkOverlap: config.chunkOverlap || 200,
            maxDocumentSize: config.maxDocumentSize || 1000000,
            supportedFormats: config.supportedFormats || ['text', 'html', 'markdown', 'json'],
            minChunkSize: config.minChunkSize || 100,
            maxChunks: config.maxChunks || 100
        };
        
        this.extractors = {
            contact: new ContactExtractor(),
            business: new BusinessInfoExtractor(),
            sentiment: new SentimentAnalyzer(),
            keywords: new KeywordExtractor()
        };
    }
    
    /**
     * Process web page content from the content script
     * @param {Object} pageData - Data from content script
     */
    async processWebPage(pageData) {
        try {
            console.log(`📄 Processing web page: ${pageData.url}`);
            
            // Extract content from page
            const extractedContent = await this.extractWebContent(pageData);
            
            // Clean and normalize content
            const cleanedContent = this.cleanContent(extractedContent);
            
            // Split into chunks
            const chunks = this.chunkContent(cleanedContent);
            
            // Extract metadata and insights
            const metadata = await this.extractMetadata(pageData, cleanedContent);
            
            // Generate summary
            const summary = this.generateSummary(cleanedContent);
            
            console.log(`✅ Processed page into ${chunks.length} chunks`);
            
            return {
                originalContent: extractedContent,
                cleanedContent,
                chunks: chunks.map((chunk, index) => ({
                    text: chunk.text,
                    type: chunk.type,
                    wordCount: chunk.wordCount,
                    chunkIndex: index,
                    metadata: chunk.metadata
                })),
                metadata,
                summary,
                processingStats: {
                    originalLength: extractedContent.length,
                    cleanedLength: cleanedContent.length,
                    chunkCount: chunks.length,
                    processingTime: Date.now()
                }
            };
            
        } catch (error) {
            console.error('❌ Error processing web page:', error);
            throw error;
        }
    }
    
    /**
     * Extract content from different page types
     */
    async extractWebContent(pageData) {
        try {
            // Enhanced content extraction using content script
            let content = '';
            
            if (pageData.content) {
                content = pageData.content;
            } else if (pageData.url) {
                // Fallback: try to extract content from URL context
                content = await this.extractFromUrl(pageData);
            }
            
            // Detect content type
            const contentType = this.detectContentType(pageData, content);
            
            // Apply content-specific extraction
            switch (contentType) {
                case 'social':
                    return this.extractSocialContent(content, pageData);
                case 'ecommerce':
                    return this.extractEcommerceContent(content, pageData);
                case 'blog':
                    return this.extractBlogContent(content, pageData);
                case 'news':
                    return this.extractNewsContent(content, pageData);
                case 'business':
                    return this.extractBusinessContent(content, pageData);
                default:
                    return this.extractGenericContent(content, pageData);
            }
            
        } catch (error) {
            console.error('Error extracting web content:', error);
            return pageData.title || pageData.url || 'Unable to extract content';
        }
    }
    
    /**
     * Detect the type of content on the page
     */
    detectContentType(pageData, content) {
        const url = pageData.url?.toLowerCase() || '';
        const title = pageData.title?.toLowerCase() || '';
        const contentLower = content?.toLowerCase() || '';
        
        // Social media platforms
        if (url.includes('facebook.com') || url.includes('twitter.com') || 
            url.includes('linkedin.com') || url.includes('instagram.com')) {
            return 'social';
        }
        
        // E-commerce platforms
        if (url.includes('amazon.com') || url.includes('shopify.com') || 
            url.includes('etsy.com') || contentLower.includes('add to cart') ||
            contentLower.includes('price') || contentLower.includes('buy now')) {
            return 'ecommerce';
        }
        
        // Blog patterns
        if (url.includes('blog') || url.includes('article') || 
            contentLower.includes('published') || contentLower.includes('author')) {
            return 'blog';
        }
        
        // News sites
        if (url.includes('news') || url.includes('cnn.com') || 
            url.includes('bbc.com') || contentLower.includes('breaking')) {
            return 'news';
        }
        
        // Business/corporate sites
        if (contentLower.includes('contact us') || contentLower.includes('about us') ||
            contentLower.includes('services') || contentLower.includes('company')) {
            return 'business';
        }
        
        return 'generic';
    }
    
    /**
     * Extract content from social media pages
     */
    extractSocialContent(content, pageData) {
        const socialContent = {
            platform: this.detectSocialPlatform(pageData.url),
            posts: this.extractSocialPosts(content),
            profiles: this.extractSocialProfiles(content),
            engagement: this.extractEngagementMetrics(content)
        };
        
        return JSON.stringify(socialContent, null, 2);
    }
    
    /**
     * Extract content from e-commerce pages
     */
    extractEcommerceContent(content, pageData) {
        const ecommerceContent = {
            products: this.extractProductInfo(content),
            prices: this.extractPriceInfo(content),
            reviews: this.extractReviewInfo(content),
            specifications: this.extractSpecifications(content)
        };
        
        return JSON.stringify(ecommerceContent, null, 2);
    }
    
    /**
     * Extract content from blog posts
     */
    extractBlogContent(content, pageData) {
        return {
            title: pageData.title,
            author: this.extractAuthor(content),
            publishDate: this.extractPublishDate(content),
            categories: this.extractCategories(content),
            content: this.extractMainContent(content),
            summary: this.generateSummary(content)
        };
    }
    
    /**
     * Extract content from news articles
     */
    extractNewsContent(content, pageData) {
        return {
            headline: pageData.title,
            byline: this.extractByline(content),
            publishTime: this.extractPublishDate(content),
            location: this.extractLocation(content),
            content: this.extractMainContent(content),
            summary: this.generateSummary(content)
        };
    }
    
    /**
     * Extract content from business websites
     */
    extractBusinessContent(content, pageData) {
        const businessInfo = this.extractors.business.extract(content);
        const contactInfo = this.extractors.contact.extract(content);
        
        return {
            businessName: this.extractBusinessName(content, pageData),
            industry: this.extractIndustry(content),
            services: this.extractServices(content),
            contactInfo,
            businessInfo,
            aboutUs: this.extractAboutSection(content),
            location: this.extractBusinessLocation(content)
        };
    }
    
    /**
     * Generic content extraction
     */
    extractGenericContent(content, pageData) {
        return {
            title: pageData.title,
            url: pageData.url,
            mainContent: this.extractMainContent(content),
            headings: this.extractHeadings(content),
            links: this.extractLinks(content),
            metadata: this.extractBasicMetadata(content)
        };
    }
    
    /**
     * Clean and normalize content
     */
    cleanContent(content) {
        if (typeof content === 'object') {
            content = JSON.stringify(content, null, 2);
        }
        
        if (typeof content !== 'string') {
            return '';
        }
        
        return content
            // Remove HTML tags
            .replace(/<[^>]*>/g, ' ')
            // Remove script and style content
            .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
            .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
            // Normalize whitespace
            .replace(/\s+/g, ' ')
            // Remove extra punctuation
            .replace(/[^\w\s\-.,!?;:()\[\]"']/g, ' ')
            // Remove URLs
            .replace(/https?:\/\/[^\s]+/g, ' ')
            // Clean up
            .trim();
    }
    
    /**
     * Split content into chunks with overlap
     */
    chunkContent(content) {
        if (!content || content.length === 0) {
            return [];
        }
        
        const chunks = [];
        const sentences = this.splitIntoSentences(content);
        let currentChunk = '';
        let sentenceIndex = 0;
        
        for (const sentence of sentences) {
            // Check if adding this sentence would exceed chunk size
            if (currentChunk.length + sentence.length > this.config.chunkSize && currentChunk.length > 0) {
                // Save current chunk if it meets minimum size
                if (currentChunk.length >= this.config.minChunkSize) {
                    chunks.push(this.createChunk(currentChunk, sentenceIndex, 'text'));
                    
                    // Stop if we've reached max chunks
                    if (chunks.length >= this.config.maxChunks) {
                        break;
                    }
                }
                
                // Start new chunk with overlap
                currentChunk = this.addOverlap(currentChunk, sentence);
                sentenceIndex++;
            } else {
                currentChunk += (currentChunk ? ' ' : '') + sentence;
            }
        }
        
        // Add final chunk
        if (currentChunk.length >= this.config.minChunkSize && chunks.length < this.config.maxChunks) {
            chunks.push(this.createChunk(currentChunk, sentenceIndex, 'text'));
        }
        
        return chunks;
    }
    
    /**
     * Create a chunk object with metadata
     */
    createChunk(text, index, type) {
        return {
            text: text.trim(),
            type,
            wordCount: text.trim().split(/\s+/).length,
            characterCount: text.length,
            metadata: {
                chunkIndex: index,
                keywords: this.extractors.keywords.extract(text),
                sentiment: this.extractors.sentiment.analyze(text),
                entities: this.extractNamedEntities(text)
            }
        };
    }
    
    /**
     * Add overlap between chunks
     */
    addOverlap(currentChunk, newSentence) {
        if (this.config.chunkOverlap <= 0) {
            return newSentence;
        }
        
        const sentences = this.splitIntoSentences(currentChunk);
        const overlapSentences = sentences.slice(-Math.ceil(this.config.chunkOverlap / 100));
        
        return overlapSentences.join(' ') + ' ' + newSentence;
    }
    
    /**
     * Split text into sentences
     */
    splitIntoSentences(text) {
        if (!text) return [];
        
        // Enhanced sentence splitting
        return text
            .split(/[.!?]+/)
            .map(s => s.trim())
            .filter(s => s.length > 10) // Filter out very short fragments
            .map(s => s + '.'); // Add period back
    }
    
    /**
     * Extract metadata from content
     */
    async extractMetadata(pageData, content) {
        try {
            const metadata = {
                url: pageData.url,
                title: pageData.title,
                domain: this.extractDomain(pageData.url),
                contentType: this.detectContentType(pageData, content),
                language: this.detectLanguage(content),
                wordCount: content.split(/\s+/).length,
                characterCount: content.length,
                
                // CRM-specific metadata
                businessInfo: this.extractors.business.extract(content),
                contactInfo: this.extractors.contact.extract(content),
                keywords: this.extractors.keywords.extract(content),
                sentiment: this.extractors.sentiment.analyze(content),
                
                // Processing metadata
                extractedAt: Date.now(),
                processorVersion: '1.0.0'
            };
            
            return metadata;
            
        } catch (error) {
            console.error('Error extracting metadata:', error);
            return {
                url: pageData.url,
                title: pageData.title,
                extractedAt: Date.now(),
                error: error.message
            };
        }
    }
    
    /**
     * Generate content summary
     */
    generateSummary(content) {
        if (!content || content.length < 100) {
            return content || '';
        }
        
        const sentences = this.splitIntoSentences(content);
        const maxSentences = Math.min(3, Math.ceil(sentences.length * 0.1));
        
        // Simple extractive summarization
        return sentences
            .slice(0, maxSentences)
            .join(' ')
            .substring(0, 300) + (content.length > 300 ? '...' : '');
    }
    
    // Helper extraction methods
    extractDomain(url) {
        try {
            return new URL(url).hostname;
        } catch {
            return 'unknown';
        }
    }
    
    detectLanguage(text) {
        // Simple language detection based on common words
        const englishWords = ['the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one', 'our', 'day'];
        const spanishWords = ['que', 'los', 'una', 'con', 'por', 'para', 'del', 'las', 'como', 'sus', 'han', 'ser', 'más', 'son'];
        
        const lowerText = text.toLowerCase();
        const englishMatches = englishWords.filter(word => lowerText.includes(' ' + word + ' ')).length;
        const spanishMatches = spanishWords.filter(word => lowerText.includes(' ' + word + ' ')).length;
        
        if (spanishMatches > englishMatches) return 'es';
        return 'en';
    }
    
    extractMainContent(content) {
        // Remove navigation, footer, and other non-content elements
        return content
            .replace(/navigation|nav|menu|sidebar/gi, '')
            .replace(/footer|copyright|privacy|terms/gi, '')
            .substring(0, 5000); // Limit main content size
    }
    
    extractHeadings(content) {
        const headings = [];
        const headingRegex = /<h[1-6][^>]*>(.*?)<\/h[1-6]>/gi;
        let match;
        
        while ((match = headingRegex.exec(content)) !== null) {
            headings.push(match[1].replace(/<[^>]*>/g, '').trim());
        }
        
        return headings;
    }
    
    extractLinks(content) {
        const links = [];
        const linkRegex = /<a[^>]*href=['"](.*?)['"][^>]*>(.*?)<\/a>/gi;
        let match;
        
        while ((match = linkRegex.exec(content)) !== null) {
            links.push({
                url: match[1],
                text: match[2].replace(/<[^>]*>/g, '').trim()
            });
        }
        
        return links.slice(0, 20); // Limit number of links
    }
    
    extractNamedEntities(text) {
        // Simple named entity extraction
        const entities = {
            emails: text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g) || [],
            phones: text.match(/\b(?:\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}\b/g) || [],
            urls: text.match(/https?:\/\/[^\s]+/g) || []
        };
        
        return entities;
    }
    
    // Content-specific extraction helpers
    detectSocialPlatform(url) {
        if (url.includes('facebook.com')) return 'facebook';
        if (url.includes('twitter.com')) return 'twitter';
        if (url.includes('linkedin.com')) return 'linkedin';
        if (url.includes('instagram.com')) return 'instagram';
        return 'unknown';
    }
    
    extractBusinessName(content, pageData) {
        // Try to extract business name from title or content
        const title = pageData.title || '';
        if (title.includes(' - ')) {
            return title.split(' - ')[0];
        }
        
        // Look for company name patterns
        const companyPattern = /(?:company|corp|inc|ltd|llc)\s*[:]?\s*([^,\n.]+)/i;
        const match = content.match(companyPattern);
        return match ? match[1].trim() : title;
    }
    
    extractIndustry(content) {
        const industries = ['technology', 'healthcare', 'finance', 'retail', 'manufacturing', 'consulting', 'education'];
        const lowerContent = content.toLowerCase();
        
        return industries.find(industry => lowerContent.includes(industry)) || 'unknown';
    }
    
    extractServices(content) {
        const serviceKeywords = ['service', 'solution', 'offering', 'product', 'consulting'];
        const services = [];
        
        for (const keyword of serviceKeywords) {
            const regex = new RegExp(`(\\w+\\s+)?${keyword}s?(\\s+\\w+)?`, 'gi');
            const matches = content.match(regex) || [];
            services.push(...matches);
        }
        
        return [...new Set(services)].slice(0, 10);
    }
    
    extractAboutSection(content) {
        const aboutRegex = /about\s+us[:\s]+(.*?)(?:contact|services|home|$)/is;
        const match = content.match(aboutRegex);
        return match ? match[1].trim().substring(0, 500) : '';
    }
    
    extractAuthor(content) {
        const authorRegex = /(?:by|author|written by)[:\s]+([^,\n.]+)/i;
        const match = content.match(authorRegex);
        return match ? match[1].trim() : '';
    }
    
    extractPublishDate(content) {
        const dateRegex = /(\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2}|\w+ \d{1,2}, \d{4})/;
        const match = content.match(dateRegex);
        return match ? match[0] : '';
    }
}

/**
 * Contact Information Extractor
 */
class ContactExtractor {
    extract(content) {
        return {
            emails: this.extractEmails(content),
            phones: this.extractPhones(content),
            addresses: this.extractAddresses(content),
            socialMedia: this.extractSocialMedia(content)
        };
    }
    
    extractEmails(content) {
        const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
        return [...new Set(content.match(emailRegex) || [])];
    }
    
    extractPhones(content) {
        const phoneRegex = /\b(?:\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}\b/g;
        return [...new Set(content.match(phoneRegex) || [])];
    }
    
    extractAddresses(content) {
        // Simple address extraction - could be enhanced
        const addressRegex = /\d+\s+[\w\s]+(?:street|st|avenue|ave|road|rd|drive|dr|lane|ln|way|blvd)[^\n,.]*/gi;
        return [...new Set(content.match(addressRegex) || [])];
    }
    
    extractSocialMedia(content) {
        const socialRegex = {
            facebook: /facebook\.com\/[\w.]+/gi,
            twitter: /twitter\.com\/[\w]+/gi,
            linkedin: /linkedin\.com\/(?:in|company)\/[\w-]+/gi,
            instagram: /instagram\.com\/[\w.]+/gi
        };
        
        const social = {};
        for (const [platform, regex] of Object.entries(socialRegex)) {
            social[platform] = [...new Set(content.match(regex) || [])];
        }
        
        return social;
    }
}

/**
 * Business Information Extractor
 */
class BusinessInfoExtractor {
    extract(content) {
        return {
            businessType: this.extractBusinessType(content),
            industry: this.extractIndustry(content),
            size: this.extractCompanySize(content),
            foundedYear: this.extractFoundedYear(content),
            headquarters: this.extractHeadquarters(content)
        };
    }
    
    extractBusinessType(content) {
        const types = ['corporation', 'llc', 'partnership', 'sole proprietorship', 'startup', 'enterprise'];
        const lowerContent = content.toLowerCase();
        return types.find(type => lowerContent.includes(type)) || 'unknown';
    }
    
    extractIndustry(content) {
        const industries = [
            'technology', 'healthcare', 'finance', 'retail', 'manufacturing',
            'consulting', 'education', 'real estate', 'automotive', 'energy'
        ];
        const lowerContent = content.toLowerCase();
        return industries.find(industry => lowerContent.includes(industry)) || 'unknown';
    }
    
    extractCompanySize(content) {
        const sizePattern = /(\d+)[+\-\s]*(?:employee|staff|people|person)/i;
        const match = content.match(sizePattern);
        if (match) {
            const num = parseInt(match[1]);
            if (num < 10) return 'small';
            if (num < 100) return 'medium';
            return 'large';
        }
        return 'unknown';
    }
    
    extractFoundedYear(content) {
        const yearPattern = /(?:founded|established|since)[:\s]*(\d{4})/i;
        const match = content.match(yearPattern);
        return match ? match[1] : null;
    }
    
    extractHeadquarters(content) {
        const hqPattern = /(?:headquarters|hq|based in)[:\s]*([^,\n.]+)/i;
        const match = content.match(hqPattern);
        return match ? match[1].trim() : null;
    }
}

/**
 * Simple Sentiment Analyzer
 */
class SentimentAnalyzer {
    constructor() {
        this.positiveWords = ['good', 'great', 'excellent', 'amazing', 'wonderful', 'fantastic', 'love', 'best', 'awesome', 'perfect'];
        this.negativeWords = ['bad', 'terrible', 'awful', 'hate', 'worst', 'horrible', 'disappointing', 'poor', 'failed', 'problems'];
    }
    
    analyze(text) {
        const words = text.toLowerCase().split(/\s+/);
        let positiveScore = 0;
        let negativeScore = 0;
        
        for (const word of words) {
            if (this.positiveWords.includes(word)) positiveScore++;
            if (this.negativeWords.includes(word)) negativeScore++;
        }
        
        const totalSentimentWords = positiveScore + negativeScore;
        if (totalSentimentWords === 0) return 'neutral';
        
        const sentiment = (positiveScore - negativeScore) / totalSentimentWords;
        if (sentiment > 0.2) return 'positive';
        if (sentiment < -0.2) return 'negative';
        return 'neutral';
    }
}

/**
 * Keyword Extractor
 */
class KeywordExtractor {
    constructor() {
        this.stopWords = new Set([
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
            'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
            'will', 'would', 'could', 'should', 'may', 'might', 'can', 'this', 'that', 'these', 'those'
        ]);
    }
    
    extract(text, maxKeywords = 10) {
        const words = text
            .toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter(word => word.length > 2 && !this.stopWords.has(word));
        
        const wordCount = {};
        for (const word of words) {
            wordCount[word] = (wordCount[word] || 0) + 1;
        }
        
        return Object.entries(wordCount)
            .sort((a, b) => b[1] - a[1])
            .slice(0, maxKeywords)
            .map(([word, count]) => ({ word, count }));
    }
}

// Export class
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DocumentProcessor;
} else {
    window.DocumentProcessor = DocumentProcessor;
}