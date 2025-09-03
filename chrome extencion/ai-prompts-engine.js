// AI Prompts Engine - Sistema avanzado de prompts para CRM
// Optimizado para máxima efectividad y respuestas precisas

class AIPromptsEngine {
    constructor() {
        this.version = '2.0.0';
        this.promptTemplates = {};
        this.userCustomPrompts = {};
        this.contextAnalyzer = new ContextAnalyzer();
        this.init();
    }

    async init() {
        await this.loadUserCustomPrompts();
        this.initializeBasePrompts();
        console.log('AI Prompts Engine v2.0.0 inicializado');
    }

    initializeBasePrompts() {
        this.promptTemplates = {
            // PROMPT OPTIMIZADO PARA RESUMIR CONVERSACIONES
            resumir: {
                systemPrompt: `Eres un analista CRM experto especializado en análisis de conversaciones comerciales. Tu objetivo es extraer insights valiosos y generar reportes estructurados que maximicen las oportunidades de cierre.

CONTEXTO OPERACIONAL:
- Analiza conversaciones de chat/WhatsApp/email entre vendedores y clientes potenciales
- Identifica patrones de comportamiento, objeciones, intereses y momentos de decisión
- Evalúa probabilidades de cierre basadas en indicadores específicos
- Genera recomendaciones accionables para el equipo de ventas

FORMATO DE RESPUESTA REQUERIDO (JSON):`,
                
                userPrompt: `Analiza la siguiente conversación/página y genera un reporte CRM detallado:

URL: {{url}}
TÍTULO: {{title}}
FECHA: {{timestamp}}

INSTRUCCIONES ESPECÍFICAS:
1. **ANÁLISIS CONTEXTUAL**: Identifica el tipo de conversación (prospección, seguimiento, negociación, objeción)
2. **EXTRACCIÓN DE DATOS**: Cliente, producto/servicio, vendedor, fechas clave
3. **EVALUACIÓN DE INTERÉS**: Nivel de engagement, preguntas realizadas, respuestas del cliente
4. **ANÁLISIS DE OBJECIONES**: Identifica dudas expresadas y su naturaleza (precio, tiempo, necesidad, confianza)
5. **PROBABILIDAD DE CIERRE**: Basada en indicadores concretos de la conversación
6. **CRONOLOGÍA**: Timeline de eventos importantes
7. **PLAN DE ACCIÓN**: Próximos pasos específicos y priorizados

DEVUELVE RESPUESTA EN ESTE FORMATO JSON EXACTO:
{
  "cliente": "Nombre del cliente extraído",
  "producto": "Producto/servicio discutido",
  "vendedor": "Nombre del vendedor",
  "probabilidad": 85,
  "nivelRiesgo": "BAJO|MEDIO|ALTO|CRÍTICO",
  "color": "#28a745|#ffc107|#fd7e14|#dc3545",
  "fecha": "ISO timestamp",
  "secciones": {
    "estadoActual": "Descripción concisa del estado actual de la oportunidad",
    "diagnostico": "Evaluación profesional del prospecto y su situación",
    "analisisCliente": "Análisis del perfil, necesidades y comportamiento del cliente",
    "cronologia": "• Fecha 1: Evento importante\n• Fecha 2: Siguiente evento\n• Fecha 3: Último evento",
    "evaluacion": "Análisis de fortalezas, debilidades y oportunidades",
    "informacionComunicada": "Resumen de información intercambiada",
    "planAccion": "[CRÍTICO]\nAcción inmediata requerida\n\n\n\n[URGENTE]\nAcciones de seguimiento\n\n\n\n[ESTRATÉGICO]\nAcciones de largo plazo",
    "pronostico": "Predicción profesional del resultado probable"
  }
}

RESPONDE ÚNICAMENTE CON EL JSON, SIN TEXTO ADICIONAL.`,
                
                temperature: 0.3,
                maxTokens: 2000
            },

            // PROMPT OPTIMIZADO PARA SPEECH DE VENTA
            speech_de_venta: {
                systemPrompt: `Eres un consultor experto en ventas y copywriting persuasivo. Tu especialidad es crear presentaciones comerciales altamente efectivas que conecten emocionalmente con los prospectos y los guíen hacia la decisión de compra.

PRINCIPIOS DE PERSUASIÓN A APLICAR:
- Autoridad y credibilidad social
- Escasez y urgencia auténtica
- Reciprocidad y valor agregado
- Compromiso y coherencia
- Prueba social específica
- Conexión emocional profunda

TU MISIÓN:
Crear un speech de venta personalizado, estructurado y altamente persuasivo basado en el análisis de la conversación/página proporcionada.`,
                
                userPrompt: `Basándote en el análisis de esta conversación/página, crea un speech de venta magistral:

URL: {{url}}
TÍTULO: {{title}}
FECHA: {{timestamp}}

CONTEXTO DETECTADO: Analiza el contenido para identificar:
- Perfil del prospecto (demografía, psicografía, necesidades)
- Producto/servicio relevante
- Objeciones potenciales identificadas
- Momento del ciclo de compra
- Puntos de dolor específicos
- Motivadores de decisión

ESTRUCTURA REQUERIDA DEL SPEECH:

**1. APERTURA MAGNÉTICA (30 segundos)**
- Hook emocional basado en el contexto específico
- Establecimiento de credibilidad relevante
- Promesa de valor clara y específica

**2. DIAGNÓSTICO DE SITUACIÓN (2 minutos)**
- Identificación de problemas específicos del prospecto
- Agravación controlada del problema
- Costo de no actuar (temporal, financiero, emocional)

**3. PRESENTACIÓN DE SOLUCIÓN (3 minutos)**
- Introducción del producto/servicio como solución perfecta
- Beneficios específicos (no características)
- Proof points y casos de éxito similares
- Demostración/visualización del resultado

**4. MANEJO DE OBJECIONES (2 minutos)**
- Anticipación y neutralización de objeciones detectadas
- Reframe de perspectiva
- Evidencia social y testimonios relevantes

**5. URGENCIA AUTÉNTICA (1 minuto)**
- Razones reales para actuar ahora
- Escasez genuina o ventaja temporal
- Costo de oportunidad de esperar

**6. LLAMADA A LA ACCIÓN DEFINITIVA (1 minuto)**
- CTA clara y específica
- Eliminación de fricción
- Facilitar el siguiente paso
- Crear momentum de decisión

INSTRUCCIONES DE REDACCIÓN:
- Usa lenguaje conversacional pero profesional
- Incorpora preguntas retóricas para engagement
- Incluye pausas estratégicas marcadas como [PAUSA]
- Señala cambios de tono como [CONFIDENCIAL], [ENTUSIASTA], [SERIO]
- Usa stories y analogías relevantes al contexto
- Mantén autenticidad evitando sonar robótico

PERSONALIZACIÓN REQUERIDA:
- Adapta ejemplos al sector/industria detectados
- Usa el nombre del prospecto si está disponible
- Referencía elementos específicos de la conversación
- Ajusta el nivel de sofisticación al perfil del cliente

DEVUELVE EL SPEECH COMPLETO LISTO PARA USAR, ESTRUCTURADO Y CRONOMETRADO.`,
                
                temperature: 0.7,
                maxTokens: 3000
            }
        };
    }

    // NUEVAS FUNCIONES AI PARA EL CRM
    initializeAdvancedPrompts() {
        const advancedPrompts = {
            // 1. ANÁLISIS DE SENTIMIENTOS Y EMOCIONES
            analisis_emocional: {
                systemPrompt: `Eres un psicólogo especializado en análisis del comportamiento del consumidor y comunicación comercial. Analiza conversaciones para detectar estados emocionales, motivaciones y resistencias del prospecto.`,
                
                userPrompt: `Analiza el estado emocional y psicológico del prospecto en esta conversación:

URL: {{url}}
TÍTULO: {{title}}

PROPORCIONA ANÁLISIS EN ESTE FORMATO JSON:
{
  "estadoEmocional": "Descripción del estado emocional dominante",
  "motivadoresPrimarios": ["Motivador 1", "Motivador 2", "Motivador 3"],
  "resistenciasDetectadas": ["Resistencia 1", "Resistencia 2"],
  "nivelConfianza": "ALTO|MEDIO|BAJO",
  "urgenciaPercibida": "ALTA|MEDIA|BAJA",
  "personalidadTipo": "Analítico|Expresivo|Conductor|Amigable",
  "estrategiaRecomendada": "Enfoque específico para este tipo de personalidad",
  "momentoOptimalContacto": "Mejor momento para el próximo contacto",
  "canalPreferido": "Canal de comunicación sugerido"
}

ANALIZA ÚNICAMENTE BASÁNDOTE EN LA COMUNICACIÓN REAL, SIN ESPECULAR.`,
                temperature: 0.4
            },

            // 2. GENERADOR DE OBJECIONES Y RESPUESTAS
            manejo_objeciones: {
                systemPrompt: `Eres un trainer experto en manejo de objeciones comerciales. Generas respuestas efectivas para superar resistencias específicas de cada prospecto.`,
                
                userPrompt: `Basándote en esta conversación, genera un arsenal completo para manejo de objeciones:

URL: {{url}}
TÍTULO: {{title}}

FORMATO DE RESPUESTA JSON:
{
  "objecionesDetectadas": [
    {
      "objecion": "Texto exacto de la objeción",
      "tipo": "Precio|Tiempo|Necesidad|Confianza|Autoridad",
      "intensidad": "Alta|Media|Baja",
      "respuestaSugerida": "Respuesta específica y persuasiva",
      "tecnicaUtilizada": "Nombre de la técnica de manejo",
      "followUp": "Pregunta de seguimiento recomendada"
    }
  ],
  "objecionesPotenciales": [
    {
      "objecion": "Objeción que podría surgir",
      "probabilidad": "Alta|Media|Baja", 
      "respuestaPreventiva": "Cómo abordarla proactivamente"
    }
  ],
  "estrategiaGeneral": "Enfoque general para este prospecto específico"
}`,
                temperature: 0.5
            },

            // 3. OPTIMIZADOR DE SEGUIMIENTO
            seguimiento_inteligente: {
                systemPrompt: `Eres un especialista en automatización de ventas y seguimiento estratégico. Diseñas secuencias de seguimiento personalizadas basadas en el comportamiento del prospecto.`,
                
                userPrompt: `Crea una estrategia de seguimiento inteligente basada en esta conversación:

URL: {{url}}
TÍTULO: {{title}}

GENERA ESTE PLAN JSON:
{
  "tipoProspecto": "Hot|Warm|Cold|Resurrection",
  "secuenciaRecomendada": [
    {
      "dia": 1,
      "canal": "Email|WhatsApp|Llamada|SMS",
      "objetivo": "Propósito específico del contacto",
      "mensaje": "Template del mensaje personalizado",
      "kpi": "Métrica a trackear"
    }
  ],
  "triggerAutomations": [
    {
      "trigger": "Acción del prospecto que dispara automatización",
      "accion": "Respuesta automática sugerida",
      "condicion": "Cuándo aplicarla"
    }
  ],
  "alertasVendedor": ["Alerta 1", "Alerta 2"],
  "fechaRevision": "Cuándo revisar manualmente el caso"
}`,
                temperature: 0.6
            },

            // 4. PREDICTOR DE INTENCIÓN DE COMPRA
            predictor_compra: {
                systemPrompt: `Eres un analista predictivo especializado en comportamiento de compra B2B y B2C. Utilizas algoritmos de machine learning conceptual para predecir intención de compra.`,
                
                userPrompt: `Analiza esta conversación y predice la intención de compra:

URL: {{url}}
TÍTULO: {{title}}

FORMATO DE PREDICCIÓN JSON:
{
  "scoreIntencion": 85,
  "probabilidadCierre": {
    "7dias": 45,
    "30dias": 70,
    "90dias": 85
  },
  "indicadoresPositivos": [
    {
      "indicador": "Comportamiento observado",
      "peso": "Alto|Medio|Bajo",
      "impacto": "Descripción del impacto en la decisión"
    }
  ],
  "señalesAlerta": ["Señal de riesgo 1", "Señal de riesgo 2"],
  "momentoOptimalCierre": "Cuándo hacer el cierre final",
  "factoresDecision": ["Factor 1", "Factor 2", "Factor 3"],
  "recomendacionEstrategica": "Próxima acción más efectiva"
}`,
                temperature: 0.3
            },

            // 5. GENERADOR DE CONTENIDO PERSONALIZADO
            contenido_personalizado: {
                systemPrompt: `Eres un especialista en marketing de contenidos y personalización. Creas assets de marketing específicos para cada prospecto basándote en sus intereses y necesidades detectadas.`,
                
                userPrompt: `Genera contenido personalizado para este prospecto:

URL: {{url}}
TÍTULO: {{title}}

CREAR ESTOS ASSETS JSON:
{
  "emailPersonalizado": {
    "asunto": "Asunto irresistible personalizado",
    "preview": "Texto de preview optimizado",
    "cuerpo": "Email completo personalizado",
    "cta": "Llamada a la acción específica"
  },
  "propuestaValor": {
    "headline": "Propuesta de valor principal",
    "subheadline": "Amplificación del beneficio",
    "beneficiosPersonalizados": ["Beneficio 1", "Beneficio 2", "Beneficio 3"]
  },
  "casosUsoEspecificos": [
    {
      "titulo": "Caso de uso relevante",
      "descripcion": "Cómo el producto/servicio soluciona su problema específico",
      "roi": "ROI esperado para este cliente"
    }
  ],
  "socialProof": [
    {
      "tipo": "Testimonial|CaseStudy|Statistic",
      "contenido": "Evidencia social relevante para este prospecto",
      "relevancia": "Por qué es relevante para este cliente"
    }
  ]
}`,
                temperature: 0.7
            }
        };

        // Agregar prompts avanzados al engine
        Object.assign(this.promptTemplates, advancedPrompts);
    }

    // SISTEMA DE PROMPTS PERSONALIZABLES POR USUARIO
    async loadUserCustomPrompts() {
        try {
            const stored = await this.getFromStorage('userCustomPrompts');
            this.userCustomPrompts = stored || {};
            console.log('Prompts personalizados cargados:', Object.keys(this.userCustomPrompts).length);
        } catch (error) {
            console.error('Error cargando prompts personalizados:', error);
            this.userCustomPrompts = {};
        }
    }

    async saveUserPrompt(promptId, customPrompt) {
        try {
            this.userCustomPrompts[promptId] = {
                ...customPrompt,
                created: Date.now(),
                version: this.version
            };
            await this.saveToStorage('userCustomPrompts', this.userCustomPrompts);
            console.log('Prompt personalizado guardado:', promptId);
            return true;
        } catch (error) {
            console.error('Error guardando prompt personalizado:', error);
            return false;
        }
    }

    getUserPrompt(promptId) {
        return this.userCustomPrompts[promptId] || null;
    }

    // GENERADOR DE PROMPTS DINÁMICOS
    buildPrompt(promptId, context = {}) {
        // Usar prompt personalizado si existe
        const userPrompt = this.getUserPrompt(promptId);
        const basePrompt = userPrompt || this.promptTemplates[promptId];
        
        if (!basePrompt) {
            throw new Error(`Prompt template not found: ${promptId}`);
        }

        // Análisis contextual avanzado
        const enrichedContext = this.contextAnalyzer.analyze(context);
        
        // Reemplazar variables en el template
        let finalPrompt = this.replaceVariables(basePrompt.userPrompt, enrichedContext);
        
        return {
            systemPrompt: basePrompt.systemPrompt,
            userPrompt: finalPrompt,
            temperature: basePrompt.temperature || 0.5,
            maxTokens: basePrompt.maxTokens || 2000,
            context: enrichedContext
        };
    }

    replaceVariables(template, context) {
        return template.replace(/\{\{(\w+)\}\}/g, (match, variable) => {
            return context[variable] || match;
        });
    }

    // SISTEMA DE A/B TESTING DE PROMPTS
    async trackPromptPerformance(promptId, result, context) {
        try {
            const performanceKey = `prompt_performance_${promptId}`;
            const stored = await this.getFromStorage(performanceKey) || { tests: [], avgScore: 0 };
            
            const testResult = {
                timestamp: Date.now(),
                context: context,
                success: result.success,
                userRating: result.rating || null,
                processingTime: result.processingTime || null
            };
            
            stored.tests.push(testResult);
            
            // Mantener solo los últimos 100 tests
            if (stored.tests.length > 100) {
                stored.tests = stored.tests.slice(-100);
            }
            
            // Calcular score promedio
            const successRate = stored.tests.filter(t => t.success).length / stored.tests.length;
            const avgRating = stored.tests
                .filter(t => t.userRating)
                .reduce((sum, t) => sum + t.userRating, 0) / stored.tests.filter(t => t.userRating).length || 0;
            
            stored.avgScore = (successRate * 0.7) + (avgRating / 5 * 0.3);
            
            await this.saveToStorage(performanceKey, stored);
            console.log(`Prompt performance tracked: ${promptId}, Score: ${stored.avgScore.toFixed(2)}`);
            
        } catch (error) {
            console.error('Error tracking prompt performance:', error);
        }
    }

    // OPTIMIZADOR AUTOMÁTICO DE PROMPTS
    async suggestPromptOptimizations(promptId) {
        try {
            const performanceData = await this.getFromStorage(`prompt_performance_${promptId}`);
            
            if (!performanceData || performanceData.tests.length < 10) {
                return null;
            }
            
            const analysis = {
                totalTests: performanceData.tests.length,
                successRate: performanceData.tests.filter(t => t.success).length / performanceData.tests.length,
                avgScore: performanceData.avgScore,
                trends: this.analyzePerformanceTrends(performanceData.tests),
                suggestions: []
            };
            
            // Generar sugerencias basadas en el análisis
            if (analysis.successRate < 0.8) {
                analysis.suggestions.push({
                    type: 'warning',
                    message: 'Baja tasa de éxito. Considera revisar la claridad de las instrucciones.',
                    priority: 'high'
                });
            }
            
            if (analysis.avgScore < 0.7) {
                analysis.suggestions.push({
                    type: 'optimization',
                    message: 'Score bajo detectado. Prueba ajustar la temperatura o agregar más contexto.',
                    priority: 'medium'
                });
            }
            
            return analysis;
            
        } catch (error) {
            console.error('Error analyzing prompt performance:', error);
            return null;
        }
    }

    analyzePerformanceTrends(tests) {
        const recentTests = tests.slice(-20);
        const olderTests = tests.slice(-40, -20);
        
        if (olderTests.length === 0) return 'insufficient_data';
        
        const recentSuccess = recentTests.filter(t => t.success).length / recentTests.length;
        const olderSuccess = olderTests.filter(t => t.success).length / olderTests.length;
        
        if (recentSuccess > olderSuccess + 0.1) return 'improving';
        if (recentSuccess < olderSuccess - 0.1) return 'declining';
        return 'stable';
    }

    // UTILS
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

// ANALIZADOR DE CONTEXTO AVANZADO
class ContextAnalyzer {
    analyze(context) {
        const enriched = { ...context };
        
        // Detectar industria/sector
        enriched.industry = this.detectIndustry(context.title, context.url);
        
        // Detectar tipo de página
        enriched.pageType = this.detectPageType(context.url, context.title);
        
        // Detectar idioma
        enriched.language = this.detectLanguage(context.title);
        
        // Detectar urgencia temporal
        enriched.urgencyLevel = this.detectUrgency(context.title, context.timestamp);
        
        // Detectar nivel de sofisticación requerido
        enriched.sophisticationLevel = this.detectSophistication(context.industry, context.url);
        
        return enriched;
    }

    detectIndustry(title, url) {
        const indicators = {
            'technology': ['software', 'app', 'tech', 'digital', 'cloud', 'saas'],
            'healthcare': ['health', 'medical', 'clinic', 'hospital', 'wellness'],
            'finance': ['bank', 'loan', 'insurance', 'invest', 'financial'],
            'education': ['course', 'training', 'academy', 'learn', 'education'],
            'ecommerce': ['shop', 'buy', 'store', 'product', 'cart'],
            'realestate': ['property', 'real estate', 'home', 'house', 'apartment'],
            'automotive': ['car', 'auto', 'vehicle', 'motor', 'drive']
        };
        
        const text = (title + ' ' + url).toLowerCase();
        
        for (const [industry, keywords] of Object.entries(indicators)) {
            if (keywords.some(keyword => text.includes(keyword))) {
                return industry;
            }
        }
        
        return 'general';
    }

    detectPageType(url, title) {
        if (url.includes('pricing') || title.includes('precio')) return 'pricing';
        if (url.includes('contact') || title.includes('contacto')) return 'contact';
        if (url.includes('about') || title.includes('nosotros')) return 'about';
        if (url.includes('product') || title.includes('producto')) return 'product';
        if (url.includes('blog') || url.includes('article')) return 'content';
        return 'general';
    }

    detectLanguage(title) {
        const spanishWords = ['el', 'la', 'de', 'y', 'que', 'en', 'con', 'para'];
        const englishWords = ['the', 'and', 'of', 'to', 'in', 'for', 'with', 'on'];
        
        const words = title.toLowerCase().split(/\s+/);
        const spanishCount = words.filter(w => spanishWords.includes(w)).length;
        const englishCount = words.filter(w => englishWords.includes(w)).length;
        
        return spanishCount > englishCount ? 'es' : 'en';
    }

    detectUrgency(title, timestamp) {
        const urgentKeywords = ['urgent', 'urgente', 'now', 'ahora', 'limited', 'limitado'];
        const text = title.toLowerCase();
        
        if (urgentKeywords.some(keyword => text.includes(keyword))) {
            return 'high';
        }
        
        // Detectar urgencia temporal (fin de mes, trimestre, etc.)
        const date = new Date(timestamp);
        const dayOfMonth = date.getDate();
        const month = date.getMonth();
        
        if (dayOfMonth > 25 || (month % 3 === 2 && dayOfMonth > 20)) {
            return 'medium';
        }
        
        return 'low';
    }

    detectSophistication(industry, url) {
        const highSophIndustries = ['finance', 'healthcare', 'technology'];
        const enterpriseIndicators = ['enterprise', 'corporate', 'business'];
        
        if (highSophIndustries.includes(industry)) return 'high';
        if (enterpriseIndicators.some(indicator => url.includes(indicator))) return 'high';
        
        return 'medium';
    }
}

// Export para uso global
if (typeof window !== 'undefined') {
    window.AIPromptsEngine = AIPromptsEngine;
}