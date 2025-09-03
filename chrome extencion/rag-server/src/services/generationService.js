const OpenAI = require('openai');
const Anthropic = require('@anthropic-ai/sdk');
const { CohereClient } = require('cohere-ai');
const logger = require('../utils/logger');
const { getCachedResponse, cacheGeneratedResponse } = require('../config/redis');
const crypto = require('crypto');

class GenerationService {
    constructor() {
        this.openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY
        });
        
        this.anthropic = new Anthropic({
            apiKey: process.env.ANTHROPIC_API_KEY
        });
        
        this.cohere = new CohereClient({
            token: process.env.COHERE_API_KEY
        });
        
        this.maxContextLength = parseInt(process.env.MAX_CONTEXT_LENGTH) || 4000;
        this.defaultModel = 'gpt-4-turbo-preview';
    }

    // Generación RAG principal
    async generateRAGResponse(query, context, options = {}) {
        try {
            const {
                model = this.defaultModel,
                temperature = 0.7,
                maxTokens = 1000,
                useCache = true,
                conversationId = null,
                streaming = false,
                language = 'es'
            } = options;

            // Crear hash para caché
            const queryHash = this.createQueryHash(query, context, model, options);
            
            // Verificar caché
            if (useCache && !streaming) {
                const cached = await getCachedResponse(queryHash);
                if (cached) {
                    logger.info('Respuesta encontrada en caché');
                    return {
                        ...cached,
                        fromCache: true,
                        timestamp: new Date().toISOString()
                    };
                }
            }

            // Generar prompt contextualizado
            const systemPrompt = this.buildSystemPrompt(language, conversationId);
            const userPrompt = this.buildUserPrompt(query, context, language);

            let response;
            if (streaming) {
                response = await this.generateStreamingResponse(model, systemPrompt, userPrompt, options);
            } else {
                response = await this.generateResponse(model, systemPrompt, userPrompt, options);
            }

            // Cachear respuesta
            if (useCache && !streaming) {
                await cacheGeneratedResponse(queryHash, response, 1800); // 30 minutos
            }

            return response;

        } catch (error) {
            logger.error('Error generando respuesta RAG:', error);
            throw new Error(`Error generando respuesta: ${error.message}`);
        }
    }

    // Generar respuesta estándar
    async generateResponse(model, systemPrompt, userPrompt, options = {}) {
        const startTime = Date.now();
        
        try {
            if (model.startsWith('gpt-')) {
                return await this.generateOpenAIResponse(model, systemPrompt, userPrompt, options);
            } else if (model.startsWith('claude-')) {
                return await this.generateAnthropicResponse(model, systemPrompt, userPrompt, options);
            } else if (model.startsWith('command')) {
                return await this.generateCohereResponse(model, systemPrompt, userPrompt, options);
            } else {
                throw new Error(`Modelo no soportado: ${model}`);
            }
        } catch (error) {
            const processingTime = Date.now() - startTime;
            logger.error(`Error generando respuesta con ${model}:`, error);
            
            return {
                content: this.generateFallbackResponse(userPrompt),
                model: 'fallback',
                usage: { total_tokens: 0 },
                processingTime,
                error: error.message,
                success: false
            };
        }
    }

    // Generar respuesta streaming
    async generateStreamingResponse(model, systemPrompt, userPrompt, options = {}) {
        const startTime = Date.now();
        
        try {
            if (model.startsWith('gpt-')) {
                return await this.generateOpenAIStreamingResponse(model, systemPrompt, userPrompt, options);
            } else if (model.startsWith('claude-')) {
                return await this.generateAnthropicStreamingResponse(model, systemPrompt, userPrompt, options);
            } else {
                throw new Error(`Streaming no soportado para el modelo: ${model}`);
            }
        } catch (error) {
            logger.error(`Error en streaming con ${model}:`, error);
            throw error;
        }
    }

    // OpenAI GPT
    async generateOpenAIResponse(model, systemPrompt, userPrompt, options = {}) {
        const { temperature = 0.7, maxTokens = 1000 } = options;
        
        const response = await this.openai.chat.completions.create({
            model: model,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            temperature,
            max_tokens: maxTokens,
            top_p: 0.9,
            frequency_penalty: 0.1,
            presence_penalty: 0.1
        });

        return {
            content: response.choices[0].message.content,
            model: response.model,
            usage: response.usage,
            processingTime: Date.now() - performance.now(),
            success: true,
            provider: 'openai'
        };
    }

    // OpenAI Streaming
    async generateOpenAIStreamingResponse(model, systemPrompt, userPrompt, options = {}) {
        const { temperature = 0.7, maxTokens = 1000, onChunk } = options;
        
        const stream = await this.openai.chat.completions.create({
            model: model,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            temperature,
            max_tokens: maxTokens,
            stream: true,
            top_p: 0.9,
            frequency_penalty: 0.1,
            presence_penalty: 0.1
        });

        let fullContent = '';
        let totalTokens = 0;

        for await (const chunk of stream) {
            const delta = chunk.choices[0]?.delta;
            if (delta?.content) {
                fullContent += delta.content;
                if (onChunk) {
                    onChunk({
                        content: delta.content,
                        fullContent,
                        done: false
                    });
                }
            }
            
            if (chunk.usage) {
                totalTokens = chunk.usage.total_tokens;
            }
        }

        return {
            content: fullContent,
            model: model,
            usage: { total_tokens: totalTokens },
            streaming: true,
            success: true,
            provider: 'openai'
        };
    }

    // Anthropic Claude
    async generateAnthropicResponse(model, systemPrompt, userPrompt, options = {}) {
        const { temperature = 0.7, maxTokens = 1000 } = options;
        
        const response = await this.anthropic.messages.create({
            model: model,
            max_tokens: maxTokens,
            temperature: temperature,
            system: systemPrompt,
            messages: [
                { role: 'user', content: userPrompt }
            ]
        });

        return {
            content: response.content[0].text,
            model: response.model,
            usage: response.usage,
            processingTime: Date.now() - performance.now(),
            success: true,
            provider: 'anthropic'
        };
    }

    // Anthropic Streaming
    async generateAnthropicStreamingResponse(model, systemPrompt, userPrompt, options = {}) {
        const { temperature = 0.7, maxTokens = 1000, onChunk } = options;
        
        const stream = await this.anthropic.messages.create({
            model: model,
            max_tokens: maxTokens,
            temperature: temperature,
            system: systemPrompt,
            messages: [
                { role: 'user', content: userPrompt }
            ],
            stream: true
        });

        let fullContent = '';
        let totalTokens = 0;

        for await (const chunk of stream) {
            if (chunk.type === 'content_block_delta') {
                const content = chunk.delta.text;
                fullContent += content;
                if (onChunk) {
                    onChunk({
                        content,
                        fullContent,
                        done: false
                    });
                }
            }
            
            if (chunk.type === 'message_stop') {
                totalTokens = chunk.message?.usage?.total_tokens || 0;
            }
        }

        return {
            content: fullContent,
            model: model,
            usage: { total_tokens: totalTokens },
            streaming: true,
            success: true,
            provider: 'anthropic'
        };
    }

    // Cohere
    async generateCohereResponse(model, systemPrompt, userPrompt, options = {}) {
        const { temperature = 0.7, maxTokens = 1000 } = options;
        
        const response = await this.cohere.chat({
            model: model,
            message: userPrompt,
            preamble: systemPrompt,
            temperature: temperature,
            max_tokens: maxTokens,
            p: 0.9
        });

        return {
            content: response.text,
            model: model,
            usage: { total_tokens: response.meta?.tokens?.total || 0 },
            processingTime: Date.now() - performance.now(),
            success: true,
            provider: 'cohere'
        };
    }

    // Construir prompt del sistema
    buildSystemPrompt(language = 'es', conversationId = null) {
        const basePrompt = language === 'es' ? `
Eres un asistente inteligente de CRM especializado en WhatsApp Business. Tu función es ayudar a los usuarios a gestionar sus conversaciones de manera eficiente y profesional.

INSTRUCCIONES PRINCIPALES:
- Proporciona respuestas útiles, precisas y contextualizadas basadas en la información disponible
- Mantén un tono profesional pero amigable
- Si no tienes información suficiente, dilo claramente y sugiere alternativas
- Prioriza la información más reciente y relevante
- Incluye referencias a las fuentes cuando sea apropiado

CAPACIDADES:
- Análisis de conversaciones de WhatsApp
- Sugerencias de respuestas personalizadas
- Resúmenes de interacciones
- Identificación de patrones y tendencias
- Recomendaciones de seguimiento

LIMITACIONES:
- No puedes acceder a información confidencial no proporcionada
- No puedes realizar acciones directas en WhatsApp
- Siempre verifico la información antes de proporcionar respuestas definitivas
        ` : `
You are an intelligent CRM assistant specialized in WhatsApp Business. Your function is to help users manage their conversations efficiently and professionally.

MAIN INSTRUCTIONS:
- Provide useful, accurate and contextualized responses based on available information
- Maintain a professional but friendly tone
- If you don't have sufficient information, say so clearly and suggest alternatives
- Prioritize the most recent and relevant information
- Include source references when appropriate

CAPABILITIES:
- WhatsApp conversation analysis
- Personalized response suggestions
- Interaction summaries
- Pattern and trend identification
- Follow-up recommendations

LIMITATIONS:
- Cannot access confidential information not provided
- Cannot perform direct actions in WhatsApp
- Always verify information before providing definitive answers
        `;

        if (conversationId) {
            const contextNote = language === 'es' 
                ? `\n\nCONTEXTO: Estás respondiendo en el contexto de la conversación ID: ${conversationId}. Prioriza la información relacionada con esta conversación específica.`
                : `\n\nCONTEXT: You are responding in the context of conversation ID: ${conversationId}. Prioritize information related to this specific conversation.`;
            return basePrompt + contextNote;
        }

        return basePrompt;
    }

    // Construir prompt del usuario
    buildUserPrompt(query, context, language = 'es') {
        const contextHeader = language === 'es' 
            ? 'CONTEXTO RELEVANTE (de conversaciones y páginas web):'
            : 'RELEVANT CONTEXT (from conversations and web pages):';
        
        const queryHeader = language === 'es' 
            ? 'CONSULTA:'
            : 'QUERY:';

        const contextText = context.text || (language === 'es' ? 'No hay contexto específico disponible.' : 'No specific context available.');

        return `${contextHeader}

${contextText}

${queryHeader}
${query}

${language === 'es' ? 
'Por favor, proporciona una respuesta útil basada en el contexto disponible. Si el contexto no es suficiente para una respuesta completa, menciona qué información adicional sería útil.' :
'Please provide a helpful response based on the available context. If the context is not sufficient for a complete answer, mention what additional information would be useful.'}`;
    }

    // Generar respuesta de fallback
    generateFallbackResponse(userPrompt) {
        return `Lo siento, he experimentado un problema técnico al procesar tu consulta. 

Tu pregunta fue: "${userPrompt.substring(0, 200)}..."

Te sugiero:
1. Reformular tu pregunta de manera más específica
2. Verificar que la información esté disponible en el sistema
3. Intentar nuevamente en unos momentos

¿Hay algo específico en lo que pueda ayudarte de manera más directa?`;
    }

    // Generar resumen de conversación
    async generateConversationSummary(conversation, options = {}) {
        try {
            const {
                model = 'gpt-3.5-turbo',
                maxLength = 300,
                language = 'es'
            } = options;

            // Preparar mensajes para resumir
            const messages = conversation.messages
                .slice(-20) // Últimos 20 mensajes
                .map(msg => `${msg.sender}: ${msg.text}`)
                .join('\n');

            const systemPrompt = language === 'es' ?
                'Eres un asistente que crea resúmenes concisos de conversaciones de WhatsApp Business. Identifica los puntos clave, temas principales y cualquier acción requerida.' :
                'You are an assistant that creates concise summaries of WhatsApp Business conversations. Identify key points, main topics and any required actions.';

            const userPrompt = `${language === 'es' ? 'Conversación a resumir' : 'Conversation to summarize'}:

Contacto: ${conversation.contact.name || conversation.contact.phone}
Mensajes:
${messages}

${language === 'es' ? 
`Crea un resumen conciso (máximo ${maxLength} caracteres) que incluya:
- Tema principal de la conversación
- Puntos clave discutidos
- Estado actual
- Acciones pendientes (si las hay)` :
`Create a concise summary (maximum ${maxLength} characters) that includes:
- Main conversation topic
- Key points discussed
- Current status
- Pending actions (if any)`}`;

            const response = await this.generateResponse(model, systemPrompt, userPrompt, {
                maxTokens: Math.ceil(maxLength / 3),
                temperature: 0.3
            });

            return {
                summary: response.content.substring(0, maxLength),
                model: response.model,
                processingTime: response.processingTime,
                success: response.success
            };

        } catch (error) {
            logger.error('Error generando resumen de conversación:', error);
            return {
                summary: conversation.generateSummary(),
                model: 'fallback',
                success: false,
                error: error.message
            };
        }
    }

    // Generar sugerencias de respuesta
    async generateResponseSuggestions(conversation, lastMessage, options = {}) {
        try {
            const {
                model = 'gpt-3.5-turbo',
                suggestionsCount = 3,
                language = 'es'
            } = options;

            const context = conversation.messages
                .slice(-10)
                .map(msg => `${msg.sender}: ${msg.text}`)
                .join('\n');

            const systemPrompt = language === 'es' ?
                'Eres un asistente de atención al cliente que genera sugerencias de respuestas profesionales para WhatsApp Business.' :
                'You are a customer service assistant that generates professional response suggestions for WhatsApp Business.';

            const userPrompt = `${language === 'es' ? 'Contexto de la conversación' : 'Conversation context'}:
Contacto: ${conversation.contact.name || conversation.contact.phone}
Historial reciente:
${context}

Último mensaje del cliente: "${lastMessage.text}"

${language === 'es' ?
`Genera ${suggestionsCount} sugerencias de respuesta profesionales y útiles. Cada sugerencia debe ser:
- Apropiada para el contexto
- Profesional pero amigable
- Específica y accionable
- De longitud moderada (1-3 oraciones)` :
`Generate ${suggestionsCount} professional and helpful response suggestions. Each suggestion should be:
- Appropriate for the context
- Professional but friendly
- Specific and actionable
- Moderate length (1-3 sentences)`}`;

            const response = await this.generateResponse(model, systemPrompt, userPrompt, {
                maxTokens: 500,
                temperature: 0.8
            });

            // Parsear sugerencias (asumiendo que están numeradas o separadas)
            const suggestions = response.content
                .split('\n')
                .filter(line => line.trim().length > 0)
                .slice(0, suggestionsCount)
                .map((suggestion, index) => ({
                    id: index + 1,
                    text: suggestion.replace(/^\d+\.?\s*/, '').trim(),
                    confidence: 0.8 - (index * 0.1)
                }));

            return {
                suggestions,
                context: {
                    conversationId: conversation.id,
                    lastMessageId: lastMessage.id,
                    model: response.model
                },
                success: response.success
            };

        } catch (error) {
            logger.error('Error generando sugerencias de respuesta:', error);
            throw error;
        }
    }

    // Análisis de sentimiento
    async analyzeSentiment(text, options = {}) {
        try {
            const { model = 'gpt-3.5-turbo', language = 'es' } = options;

            const systemPrompt = language === 'es' ?
                'Eres un analista de sentimientos especializado en conversaciones de servicio al cliente. Analiza el tono y la emoción del texto.' :
                'You are a sentiment analyst specialized in customer service conversations. Analyze the tone and emotion of the text.';

            const userPrompt = `${language === 'es' ? 'Texto a analizar' : 'Text to analyze'}: "${text}"

${language === 'es' ?
'Proporciona un análisis de sentimiento que incluya:
1. Sentimiento general (positivo/neutral/negativo)
2. Puntuación de -1 (muy negativo) a +1 (muy positivo)
3. Nivel de confianza (0-1)
4. Emociones específicas detectadas
5. Breve explicación

Responde en formato JSON.' :
'Provide a sentiment analysis that includes:
1. Overall sentiment (positive/neutral/negative)
2. Score from -1 (very negative) to +1 (very positive)
3. Confidence level (0-1)
4. Specific emotions detected
5. Brief explanation

Respond in JSON format.'}`;

            const response = await this.generateResponse(model, systemPrompt, userPrompt, {
                maxTokens: 300,
                temperature: 0.3
            });

            try {
                const analysis = JSON.parse(response.content);
                return {
                    ...analysis,
                    model: response.model,
                    success: true
                };
            } catch (parseError) {
                // Fallback si no se puede parsear JSON
                return {
                    sentiment: 'neutral',
                    score: 0,
                    confidence: 0.5,
                    emotions: [],
                    explanation: response.content,
                    model: response.model,
                    success: true,
                    parseError: true
                };
            }

        } catch (error) {
            logger.error('Error en análisis de sentimiento:', error);
            throw error;
        }
    }

    // Crear hash para caché
    createQueryHash(query, context, model, options) {
        const hashInput = JSON.stringify({
            query,
            contextLength: context?.length || 0,
            model,
            temperature: options.temperature || 0.7,
            maxTokens: options.maxTokens || 1000
        });
        
        return crypto.createHash('md5').update(hashInput).digest('hex');
    }

    // Obtener estadísticas de uso
    async getUsageStats() {
        try {
            // Aquí podrías implementar tracking de uso desde Redis o base de datos
            return {
                totalRequests: 0,
                averageResponseTime: 0,
                modelUsage: {},
                cacheHitRate: 0,
                errorRate: 0
            };
        } catch (error) {
            logger.error('Error obteniendo estadísticas de uso:', error);
            return null;
        }
    }
}

module.exports = GenerationService;