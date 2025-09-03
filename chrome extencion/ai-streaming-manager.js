// AI Streaming Manager - Sistema avanzado de streaming para respuestas AI
// Optimizado para experiencia de usuario fluida y manejo robusto

class AIStreamingManager {
    constructor() {
        this.version = '2.0.0';
        this.activeStreams = new Map();
        this.streamingConfig = {
            chunkSize: 1024,
            updateInterval: 100,
            timeout: 45000,
            retryAttempts: 3,
            bufferSize: 8192
        };
        this.metrics = {
            totalStreams: 0,
            successfulStreams: 0,
            avgResponseTime: 0,
            errors: []
        };
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initializeWebSocket();
        console.log('AI Streaming Manager v2.0.0 inicializado');
    }

    setupEventListeners() {
        // Listener para cleanup al cerrar la ventana
        window.addEventListener('beforeunload', () => {
            this.cleanup();
        });

        // Listener para cambios de conexión
        window.addEventListener('online', () => {
            console.log('Conexión restaurada, reconectando streams...');
            this.reconnectActiveStreams();
        });

        window.addEventListener('offline', () => {
            console.log('Conexión perdida, pausando streams...');
            this.pauseActiveStreams();
        });
    }

    initializeWebSocket() {
        // Inicializar WebSocket para streaming real-time si está disponible
        try {
            const wsUrl = 'wss://ray.cloude.es/ws/streaming';
            this.websocket = new WebSocket(wsUrl);
            
            this.websocket.onopen = () => {
                console.log('WebSocket conectado para streaming');
            };

            this.websocket.onmessage = (event) => {
                this.handleWebSocketMessage(event.data);
            };

            this.websocket.onerror = () => {
                console.log('WebSocket no disponible, usando HTTP streaming');
                this.websocket = null;
            };

        } catch (error) {
            console.log('WebSocket no soportado, usando HTTP streaming');
            this.websocket = null;
        }
    }

    /**
     * Iniciar streaming de respuesta AI
     */
    async startStream(requestData, callbacks = {}) {
        const streamId = this.generateStreamId();
        const startTime = Date.now();

        console.log(`Iniciando stream ${streamId}:`, requestData.accion);

        const streamContext = {
            id: streamId,
            startTime: startTime,
            requestData: requestData,
            callbacks: callbacks,
            buffer: '',
            status: 'initializing',
            retryCount: 0,
            chunks: [],
            totalBytes: 0,
            controller: new AbortController()
        };

        this.activeStreams.set(streamId, streamContext);
        this.metrics.totalStreams++;

        try {
            // Decidir método de streaming
            if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
                return await this.streamViaWebSocket(streamContext);
            } else {
                return await this.streamViaHTTP(streamContext);
            }
        } catch (error) {
            console.error(`Error en stream ${streamId}:`, error);
            this.handleStreamError(streamContext, error);
            return null;
        }
    }

    /**
     * Streaming via WebSocket (preferido)
     */
    async streamViaWebSocket(streamContext) {
        const { id, requestData, callbacks } = streamContext;
        
        streamContext.status = 'streaming';
        this.notifyCallback(callbacks.onStart, { streamId: id });

        // Enviar request via WebSocket
        const wsRequest = {
            type: 'stream_request',
            id: id,
            data: requestData,
            timestamp: Date.now()
        };

        this.websocket.send(JSON.stringify(wsRequest));

        // Setup timeout
        const timeout = setTimeout(() => {
            this.handleStreamTimeout(streamContext);
        }, this.streamingConfig.timeout);

        streamContext.timeout = timeout;
        
        return new Promise((resolve, reject) => {
            streamContext.resolve = resolve;
            streamContext.reject = reject;
        });
    }

    /**
     * Streaming via HTTP (fallback)
     */
    async streamViaHTTP(streamContext) {
        const { id, requestData, callbacks, controller } = streamContext;
        
        streamContext.status = 'streaming';
        this.notifyCallback(callbacks.onStart, { streamId: id });

        const url = 'https://ray.cloude.es/webhook/resumenai';
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
            'X-Requested-With': 'XMLHttpRequest',
            'X-Stream-ID': id
        };

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify({
                    ...requestData,
                    streaming: true,
                    streamId: id
                }),
                signal: controller.signal
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            return await this.processHTTPStream(response, streamContext);

        } catch (error) {
            if (error.name === 'AbortError') {
                console.log(`Stream ${id} cancelado`);
                return null;
            }
            throw error;
        }
    }

    /**
     * Procesar stream HTTP
     */
    async processHTTPStream(response, streamContext) {
        const { id, callbacks } = streamContext;
        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        let buffer = '';
        let lastUpdate = Date.now();

        try {
            while (true) {
                const { done, value } = await reader.read();

                if (done) {
                    console.log(`Stream ${id} completado`);
                    return this.finalizeStream(streamContext, buffer);
                }

                const chunk = decoder.decode(value, { stream: true });
                buffer += chunk;
                streamContext.buffer = buffer;
                streamContext.totalBytes += chunk.length;
                streamContext.chunks.push({
                    data: chunk,
                    timestamp: Date.now(),
                    size: chunk.length
                });

                // Throttle de updates para evitar spam
                const now = Date.now();
                if (now - lastUpdate > this.streamingConfig.updateInterval) {
                    this.notifyCallback(callbacks.onProgress, {
                        streamId: id,
                        data: buffer,
                        chunk: chunk,
                        progress: this.calculateProgress(streamContext),
                        stats: this.getStreamStats(streamContext)
                    });
                    lastUpdate = now;
                }

                // Detectar si es JSON streaming o texto plano
                if (this.isJSONChunk(chunk)) {
                    this.processJSONChunk(chunk, streamContext);
                }
            }
        } catch (error) {
            console.error(`Error procesando stream ${id}:`, error);
            throw error;
        }
    }

    /**
     * Manejar mensaje WebSocket
     */
    handleWebSocketMessage(data) {
        try {
            const message = JSON.parse(data);
            const streamContext = this.activeStreams.get(message.id);

            if (!streamContext) return;

            switch (message.type) {
                case 'stream_chunk':
                    this.handleStreamChunk(streamContext, message.data);
                    break;
                case 'stream_complete':
                    this.finalizeStream(streamContext, message.data);
                    break;
                case 'stream_error':
                    this.handleStreamError(streamContext, message.error);
                    break;
                default:
                    console.warn('Tipo de mensaje WebSocket desconocido:', message.type);
            }
        } catch (error) {
            console.error('Error procesando mensaje WebSocket:', error);
        }
    }

    /**
     * Manejar chunk de stream
     */
    handleStreamChunk(streamContext, chunk) {
        const { id, callbacks } = streamContext;
        
        streamContext.buffer += chunk;
        streamContext.totalBytes += chunk.length;
        streamContext.chunks.push({
            data: chunk,
            timestamp: Date.now(),
            size: chunk.length
        });

        this.notifyCallback(callbacks.onProgress, {
            streamId: id,
            data: streamContext.buffer,
            chunk: chunk,
            progress: this.calculateProgress(streamContext),
            stats: this.getStreamStats(streamContext)
        });
    }

    /**
     * Finalizar stream
     */
    finalizeStream(streamContext, finalData) {
        const { id, callbacks, startTime } = streamContext;
        const endTime = Date.now();
        const duration = endTime - startTime;

        streamContext.status = 'completed';
        streamContext.endTime = endTime;
        streamContext.duration = duration;

        console.log(`Stream ${id} finalizado en ${duration}ms`);

        // Actualizar métricas
        this.metrics.successfulStreams++;
        this.metrics.avgResponseTime = 
            (this.metrics.avgResponseTime * (this.metrics.successfulStreams - 1) + duration) 
            / this.metrics.successfulStreams;

        // Callback de finalización
        this.notifyCallback(callbacks.onComplete, {
            streamId: id,
            data: finalData || streamContext.buffer,
            stats: this.getStreamStats(streamContext),
            duration: duration
        });

        // Cleanup
        if (streamContext.timeout) {
            clearTimeout(streamContext.timeout);
        }

        // Mantener contexto por un tiempo para debugging
        setTimeout(() => {
            this.activeStreams.delete(id);
        }, 30000);

        if (streamContext.resolve) {
            streamContext.resolve({
                success: true,
                data: finalData || streamContext.buffer,
                streamId: id,
                stats: this.getStreamStats(streamContext)
            });
        }

        return {
            success: true,
            data: finalData || streamContext.buffer,
            streamId: id,
            stats: this.getStreamStats(streamContext)
        };
    }

    /**
     * Manejar errores de stream
     */
    handleStreamError(streamContext, error) {
        const { id, callbacks, retryCount } = streamContext;
        
        console.error(`Error en stream ${id}:`, error);
        
        // Intentar retry si no hemos excedido el límite
        if (retryCount < this.streamingConfig.retryAttempts) {
            console.log(`Intentando retry ${retryCount + 1}/${this.streamingConfig.retryAttempts} para stream ${id}`);
            streamContext.retryCount++;
            
            // Retry con backoff exponencial
            const delay = Math.pow(2, retryCount) * 1000;
            setTimeout(() => {
                this.retryStream(streamContext);
            }, delay);
            
            return;
        }

        // Error definitivo
        streamContext.status = 'error';
        this.metrics.errors.push({
            streamId: id,
            error: error.message,
            timestamp: Date.now()
        });

        this.notifyCallback(callbacks.onError, {
            streamId: id,
            error: error,
            retryCount: retryCount
        });

        if (streamContext.reject) {
            streamContext.reject(error);
        }

        this.cleanup();
    }

    /**
     * Manejar timeout de stream
     */
    handleStreamTimeout(streamContext) {
        const { id } = streamContext;
        console.warn(`Stream ${id} timeout después de ${this.streamingConfig.timeout}ms`);
        
        const timeoutError = new Error(`Stream timeout después de ${this.streamingConfig.timeout}ms`);
        this.handleStreamError(streamContext, timeoutError);
    }

    /**
     * Reintentar stream
     */
    async retryStream(streamContext) {
        const { id, requestData, callbacks } = streamContext;
        
        console.log(`Reintentando stream ${id}...`);
        
        // Reset estado
        streamContext.buffer = '';
        streamContext.chunks = [];
        streamContext.totalBytes = 0;
        streamContext.status = 'retrying';
        
        try {
            if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
                await this.streamViaWebSocket(streamContext);
            } else {
                await this.streamViaHTTP(streamContext);
            }
        } catch (error) {
            this.handleStreamError(streamContext, error);
        }
    }

    /**
     * Cancelar stream
     */
    cancelStream(streamId) {
        const streamContext = this.activeStreams.get(streamId);
        if (!streamContext) return false;

        console.log(`Cancelando stream ${streamId}`);
        
        if (streamContext.controller) {
            streamContext.controller.abort();
        }

        if (streamContext.timeout) {
            clearTimeout(streamContext.timeout);
        }

        streamContext.status = 'cancelled';
        this.activeStreams.delete(streamId);
        
        return true;
    }

    /**
     * Pausar streams activos
     */
    pauseActiveStreams() {
        this.activeStreams.forEach((streamContext, id) => {
            if (streamContext.status === 'streaming') {
                streamContext.status = 'paused';
                console.log(`Stream ${id} pausado`);
            }
        });
    }

    /**
     * Reconectar streams activos
     */
    reconnectActiveStreams() {
        this.activeStreams.forEach((streamContext, id) => {
            if (streamContext.status === 'paused') {
                console.log(`Reconectando stream ${id}...`);
                this.retryStream(streamContext);
            }
        });
    }

    /**
     * Cleanup general
     */
    cleanup() {
        this.activeStreams.forEach((streamContext, id) => {
            this.cancelStream(id);
        });

        if (this.websocket) {
            this.websocket.close();
        }
    }

    // UTILITY METHODS

    generateStreamId() {
        return `stream_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    calculateProgress(streamContext) {
        // Progreso estimado basado en tiempo transcurrido
        const elapsed = Date.now() - streamContext.startTime;
        const estimated = Math.min(elapsed / 10000, 0.9); // Max 90% hasta completar
        return Math.round(estimated * 100);
    }

    getStreamStats(streamContext) {
        return {
            id: streamContext.id,
            status: streamContext.status,
            startTime: streamContext.startTime,
            duration: streamContext.endTime ? streamContext.endTime - streamContext.startTime : Date.now() - streamContext.startTime,
            totalBytes: streamContext.totalBytes,
            chunksReceived: streamContext.chunks.length,
            retryCount: streamContext.retryCount,
            avgChunkSize: streamContext.chunks.length > 0 ? streamContext.totalBytes / streamContext.chunks.length : 0
        };
    }

    isJSONChunk(chunk) {
        try {
            JSON.parse(chunk);
            return true;
        } catch {
            return chunk.includes('{') || chunk.includes('}');
        }
    }

    processJSONChunk(chunk, streamContext) {
        // Intentar parsear chunks JSON progresivos
        try {
            const parsed = JSON.parse(streamContext.buffer);
            // Si se parsea exitosamente, notificar datos estructurados
            this.notifyCallback(streamContext.callbacks.onStructuredData, {
                streamId: streamContext.id,
                parsedData: parsed
            });
        } catch {
            // Buffer aún no contiene JSON completo
        }
    }

    notifyCallback(callback, data) {
        if (typeof callback === 'function') {
            try {
                callback(data);
            } catch (error) {
                console.error('Error en callback:', error);
            }
        }
    }

    /**
     * Obtener métricas del sistema
     */
    getMetrics() {
        return {
            ...this.metrics,
            activeStreams: this.activeStreams.size,
            successRate: this.metrics.totalStreams > 0 ? 
                this.metrics.successfulStreams / this.metrics.totalStreams : 0,
            recentErrors: this.metrics.errors.slice(-10)
        };
    }

    /**
     * Configurar opciones de streaming
     */
    configure(options) {
        Object.assign(this.streamingConfig, options);
        console.log('Streaming configurado:', this.streamingConfig);
    }

    /**
     * Test de conectividad
     */
    async testConnectivity() {
        try {
            const response = await fetch('https://ray.cloude.es/webhook/health', {
                method: 'GET',
                timeout: 5000
            });
            
            return {
                connected: response.ok,
                latency: Date.now() - startTime,
                supports_streaming: response.headers.get('X-Supports-Streaming') === 'true'
            };
        } catch (error) {
            return {
                connected: false,
                error: error.message
            };
        }
    }
}

// Crear instancia global
if (typeof window !== 'undefined') {
    window.AIStreamingManager = AIStreamingManager;
    window.streamingManager = new AIStreamingManager();
}