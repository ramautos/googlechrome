// User Context Manager - Personalización inteligente basada en contexto
// Adapta prompts y respuestas según el perfil y preferencias del usuario

class UserContextManager {
    constructor() {
        this.contextKey = 'user_context_profile';
        this.interactionKey = 'user_interactions';
        this.preferencesKey = 'user_preferences';
        this.context = null;
        this.init();
    }

    async init() {
        await this.loadUserContext();
        console.log('User Context Manager inicializado');
    }

    /**
     * Cargar contexto del usuario desde storage
     */
    async loadUserContext() {
        try {
            const stored = await this.getFromStorage(this.contextKey);
            this.context = stored || this.createDefaultContext();
            
            // Actualizar timestamps
            this.context.lastSession = Date.now();
            await this.saveContext();
            
        } catch (error) {
            console.error('Error cargando contexto de usuario:', error);
            this.context = this.createDefaultContext();
        }
    }

    /**
     * Crear contexto por defecto
     */
    createDefaultContext() {
        return {
            // Perfil básico
            profile: {
                role: 'unknown',           // sales_rep, manager, admin, etc.
                experience: 'beginner',    // beginner, intermediate, expert
                industry: 'unknown',       // tech, real_estate, insurance, etc.
                company_size: 'unknown',   // startup, small, medium, enterprise
                language: 'es'             // es, en
            },
            
            // Preferencias de contenido
            preferences: {
                detail_level: 'medium',    // brief, medium, detailed
                tone: 'professional',      // casual, professional, formal
                format: 'structured',      // bullet_points, structured, narrative
                focus: 'balanced',         // action_oriented, analysis_focused, balanced
                include_examples: true,
                include_metrics: true
            },
            
            // Patrones de uso
            usage_patterns: {
                most_used_action: null,
                preferred_time: null,
                avg_session_length: 0,
                total_sessions: 0
            },
            
            // Contexto de dominio
            domain_context: {
                primary_domains: [],       // dominios más visitados
                page_types: [],           // tipos de páginas más analizadas
                keywords: []              // palabras clave frecuentes
            },
            
            // Metadata
            created_at: Date.now(),
            last_session: Date.now(),
            version: '1.0'
        };
    }

    /**
     * Analizar y actualizar contexto basado en la actividad del usuario
     */
    async updateContextFromActivity(url, title, action, success) {
        try {
            // Actualizar patrones de uso
            this.updateUsagePatterns(action, success);
            
            // Analizar dominio y tipo de página
            this.analyzeDomainContext(url, title);
            
            // Detectar rol y industria basado en patrones
            this.inferUserProfile(url, title);
            
            // Guardar cambios
            await this.saveContext();
            
            console.log('Contexto actualizado desde actividad');
        } catch (error) {
            console.error('Error actualizando contexto:', error);
        }
    }

    /**
     * Actualizar patrones de uso
     */
    updateUsagePatterns(action, success) {
        const patterns = this.context.usage_patterns;
        
        // Contar sesiones
        patterns.total_sessions++;
        
        // Acción más utilizada
        if (!patterns.most_used_action) {
            patterns.most_used_action = action;
        } else if (patterns.most_used_action !== action) {
            // Simple contador - en implementación real se podría usar un objeto
            patterns.most_used_action = action; // Simplificado
        }
        
        // Hora preferida
        const currentHour = new Date().getHours();
        patterns.preferred_time = currentHour;
    }

    /**
     * Analizar contexto de dominio
     */
    analyzeDomainContext(url, title) {
        try {
            const urlObj = new URL(url);
            const domain = urlObj.hostname;
            
            // Agregar dominio a los principales
            if (!this.context.domain_context.primary_domains.includes(domain)) {
                this.context.domain_context.primary_domains.push(domain);
                // Mantener solo los últimos 10 dominios
                if (this.context.domain_context.primary_domains.length > 10) {
                    this.context.domain_context.primary_domains.shift();
                }
            }
            
            // Analizar tipo de página
            const pageType = this.classifyPageType(url, title);
            if (pageType && !this.context.domain_context.page_types.includes(pageType)) {
                this.context.domain_context.page_types.push(pageType);
                if (this.context.domain_context.page_types.length > 5) {
                    this.context.domain_context.page_types.shift();
                }
            }
            
            // Extraer keywords del título
            const keywords = this.extractKeywords(title);
            this.context.domain_context.keywords = [
                ...new Set([...this.context.domain_context.keywords, ...keywords])
            ].slice(0, 20); // Mantener solo 20 keywords más relevantes
            
        } catch (error) {
            console.error('Error analizando contexto de dominio:', error);
        }
    }

    /**
     * Inferir perfil del usuario basado en patrones
     */
    inferUserProfile(url, title) {
        const domain = new URL(url).hostname.toLowerCase();
        const titleLower = title.toLowerCase();
        
        // Detectar industria
        if (domain.includes('real') || titleLower.includes('inmobil') || titleLower.includes('propiedad')) {
            this.context.profile.industry = 'real_estate';
        } else if (domain.includes('tech') || titleLower.includes('software') || titleLower.includes('app')) {
            this.context.profile.industry = 'tech';
        } else if (titleLower.includes('seguro') || titleLower.includes('insurance')) {
            this.context.profile.industry = 'insurance';
        }
        
        // Detectar rol basado en URLs y títulos
        if (titleLower.includes('manager') || titleLower.includes('director') || url.includes('admin')) {
            this.context.profile.role = 'manager';
        } else if (titleLower.includes('sales') || titleLower.includes('venta') || titleLower.includes('comercial')) {
            this.context.profile.role = 'sales_rep';
        }
        
        // Inferir nivel de experiencia basado en uso
        if (this.context.usage_patterns.total_sessions > 50) {
            this.context.profile.experience = 'expert';
        } else if (this.context.usage_patterns.total_sessions > 15) {
            this.context.profile.experience = 'intermediate';
        }
    }

    /**
     * Personalizar prompt basado en el contexto del usuario
     */
    personalizePrompt(basePrompt, action, url, title) {
        try {
            const profile = this.context.profile;
            const preferences = this.context.preferences;
            const domainContext = this.context.domain_context;
            
            // Crear contexto personalizado
            let personalizedPrompt = basePrompt;
            
            // Agregar contexto de perfil
            personalizedPrompt += this.buildProfileContext(profile);
            
            // Agregar preferencias de formato
            personalizedPrompt += this.buildPreferencesContext(preferences);
            
            // Agregar contexto de dominio específico
            personalizedPrompt += this.buildDomainContext(domainContext, url, title);
            
            // Agregar instrucciones específicas por rol
            personalizedPrompt += this.buildRoleSpecificInstructions(profile.role, action);
            
            return personalizedPrompt;
            
        } catch (error) {
            console.error('Error personalizando prompt:', error);
            return basePrompt;
        }
    }

    /**
     * Construir contexto de perfil
     */
    buildProfileContext(profile) {
        let context = '\n\n**CONTEXTO DEL USUARIO:**\n';
        
        context += `- Rol: ${this.translateRole(profile.role)}\n`;
        context += `- Nivel de experiencia: ${this.translateExperience(profile.experience)}\n`;
        context += `- Industria: ${this.translateIndustry(profile.industry)}\n`;
        context += `- Idioma preferido: ${profile.language}\n`;
        
        return context;
    }

    /**
     * Construir contexto de preferencias
     */
    buildPreferencesContext(preferences) {
        let context = '\n**PREFERENCIAS DE FORMATO:**\n';
        
        context += `- Nivel de detalle: ${preferences.detail_level}\n`;
        context += `- Tono: ${preferences.tone}\n`;
        context += `- Formato: ${preferences.format}\n`;
        context += `- Enfoque: ${preferences.focus}\n`;
        
        if (preferences.include_examples) {
            context += '- IMPORTANTE: Incluir ejemplos específicos relevantes\n';
        }
        
        if (preferences.include_metrics) {
            context += '- IMPORTANTE: Incluir métricas y KPIs cuando sea apropiado\n';
        }
        
        return context;
    }

    /**
     * Construir contexto de dominio
     */
    buildDomainContext(domainContext, currentUrl, currentTitle) {
        let context = '\n**CONTEXTO DE DOMINIO:**\n';
        
        if (domainContext.primary_domains.length > 0) {
            context += `- Dominios frecuentes: ${domainContext.primary_domains.slice(0, 3).join(', ')}\n`;
        }
        
        if (domainContext.page_types.length > 0) {
            context += `- Tipos de páginas analizadas: ${domainContext.page_types.join(', ')}\n`;
        }
        
        if (domainContext.keywords.length > 0) {
            const relevantKeywords = domainContext.keywords.slice(0, 5);
            context += `- Palabras clave frecuentes: ${relevantKeywords.join(', ')}\n`;
        }
        
        // Contexto de la página actual
        const pageType = this.classifyPageType(currentUrl, currentTitle);
        if (pageType) {
            context += `- Tipo de página actual: ${pageType}\n`;
        }
        
        return context;
    }

    /**
     * Construir instrucciones específicas por rol
     */
    buildRoleSpecificInstructions(role, action) {
        let instructions = '\n**INSTRUCCIONES ESPECÍFICAS:**\n';
        
        switch (role) {
            case 'sales_rep':
                instructions += '- Enfocar en acciones inmediatas y técnicas de cierre\n';
                instructions += '- Incluir scripts y frases específicas\n';
                instructions += '- Priorizar métricas de conversión\n';
                break;
                
            case 'manager':
                instructions += '- Incluir análisis estratégico y visión general\n';
                instructions += '- Enfocar en KPIs y métricas de equipo\n';
                instructions += '- Proporcionar insights para coaching\n';
                break;
                
            case 'admin':
                instructions += '- Incluir aspectos de proceso y eficiencia\n';
                instructions += '- Enfocar en optimización y automatización\n';
                instructions += '- Proporcionar datos para reporting\n';
                break;
                
            default:
                instructions += '- Proporcionar explicaciones claras y contexto\n';
                instructions += '- Incluir guías paso a paso\n';
                break;
        }
        
        // Instrucciones específicas por acción
        if (action === 'resumir') {
            instructions += '- Destacar puntos críticos para la toma de decisiones\n';
        } else if (action === 'speech_de_venta') {
            instructions += '- Adaptar el lenguaje al perfil del prospecto\n';
            instructions += '- Incluir técnicas de persuasión apropiadas\n';
        }
        
        return instructions;
    }

    /**
     * Obtener recomendaciones contextuales
     */
    getContextualRecommendations(action) {
        const recommendations = [];
        const profile = this.context.profile;
        const patterns = this.context.usage_patterns;
        
        // Recomendaciones basadas en experiencia
        if (profile.experience === 'beginner') {
            recommendations.push({
                type: 'tip',
                message: 'Consejo: Revisa las secciones de "Plan de Acción" para obtener pasos específicos',
                priority: 'high'
            });
        }
        
        // Recomendaciones basadas en patrones de uso
        if (patterns.most_used_action && patterns.most_used_action !== action) {
            recommendations.push({
                type: 'suggestion',
                message: `También podrías probar "${patterns.most_used_action}" que has usado frecuentemente`,
                priority: 'medium'
            });
        }
        
        // Recomendaciones basadas en hora del día
        const currentHour = new Date().getHours();
        if (currentHour >= 18 && action === 'speech_de_venta') {
            recommendations.push({
                type: 'timing',
                message: 'Es tarde para llamadas. Considera preparar el speech para mañana temprano',
                priority: 'medium'
            });
        }
        
        return recommendations;
    }

    // Utility methods
    classifyPageType(url, title) {
        const urlLower = url.toLowerCase();
        const titleLower = title.toLowerCase();
        
        if (urlLower.includes('whatsapp') || titleLower.includes('whatsapp')) return 'messaging';
        if (urlLower.includes('crm') || titleLower.includes('crm')) return 'crm';
        if (urlLower.includes('sales') || titleLower.includes('venta')) return 'sales_page';
        if (urlLower.includes('contact') || titleLower.includes('contacto')) return 'contact_page';
        if (urlLower.includes('lead') || titleLower.includes('prospecto')) return 'lead_page';
        if (urlLower.includes('dashboard') || titleLower.includes('panel')) return 'dashboard';
        
        return 'general';
    }

    extractKeywords(text) {
        if (!text) return [];
        
        return text
            .toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter(word => word.length > 3)
            .filter(word => !this.isStopWord(word))
            .slice(0, 10);
    }

    isStopWord(word) {
        const stopWords = ['este', 'esta', 'estas', 'estos', 'para', 'con', 'por', 'en', 'de', 'la', 'el', 'y', 'a', 'que', 'se', 'del', 'es'];
        return stopWords.includes(word);
    }

    translateRole(role) {
        const translations = {
            'sales_rep': 'Representante de ventas',
            'manager': 'Gerente/Manager',
            'admin': 'Administrador',
            'unknown': 'No especificado'
        };
        return translations[role] || role;
    }

    translateExperience(experience) {
        const translations = {
            'beginner': 'Principiante',
            'intermediate': 'Intermedio',
            'expert': 'Experto'
        };
        return translations[experience] || experience;
    }

    translateIndustry(industry) {
        const translations = {
            'real_estate': 'Bienes raíces',
            'tech': 'Tecnología',
            'insurance': 'Seguros',
            'unknown': 'No especificado'
        };
        return translations[industry] || industry;
    }

    async saveContext() {
        await this.saveToStorage(this.contextKey, this.context);
    }

    // Storage methods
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
}

// Export para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UserContextManager;
} else if (typeof window !== 'undefined') {
    window.UserContextManager = UserContextManager;
}