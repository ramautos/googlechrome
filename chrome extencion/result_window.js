// APP CLOUDE CRM - Result Window Controller
// Handles elegant display of webhook JSON data in 800x600 window

class ResultWindowController {
    constructor() {
        this.data = null;
        this.rawData = null;
        this.init();
    }

    init() {
        console.log('ResultWindow: Inicializando controlador');
        this.bindEvents();
        this.loadData();
    }

    bindEvents() {
        // Header actions
        document.getElementById('closeBtn')?.addEventListener('click', () => window.close());
        document.getElementById('refreshBtn')?.addEventListener('click', () => this.loadData());
        document.getElementById('exportBtn')?.addEventListener('click', () => this.exportReport());

        // Footer actions
        document.getElementById('createNoteBtn')?.addEventListener('click', () => this.createNote());
        document.getElementById('createTaskBtn')?.addEventListener('click', () => this.createTask());
        document.getElementById('copyReportBtn')?.addEventListener('click', () => this.copyReport());
        document.getElementById('emailReportBtn')?.addEventListener('click', () => this.emailReport());

        // Error retry
        document.getElementById('retryBtn')?.addEventListener('click', () => this.loadData());

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key) {
                    case 'w': e.preventDefault(); window.close(); break;
                    case 'r': e.preventDefault(); this.loadData(); break;
                    case 'c': e.preventDefault(); this.copyReport(); break;
                }
            }
            if (e.key === 'Escape') window.close();
        });
    }

    async loadData() {
        this.showLoading();
        
        try {
            const result = await this.getStorageData(['parsedData', 'modalContent', 'contextData']);
            console.log('ResultWindow: Datos cargados desde storage:', result);

            if (result.parsedData) {
                this.rawData = result.modalContent;
                this.data = result.parsedData;
                
                // Si es array, tomar el primer elemento
                if (Array.isArray(this.data) && this.data.length > 0) {
                    this.data = this.data[0];
                }
                
                this.renderData();
                this.showMainContent();
            } else if (result.modalContent) {
                // Fallback para contenido HTML directo
                this.renderFallbackContent(result.modalContent);
                this.showMainContent();
            } else {
                this.showError('No se encontraron datos para mostrar');
            }
            
        } catch (error) {
            console.error('ResultWindow: Error cargando datos:', error);
            this.showError('Error al cargar los datos del análisis');
        }
    }

    getStorageData(keys) {
        return new Promise((resolve) => {
            chrome.storage.local.get(keys, resolve);
        });
    }

    renderData() {
        if (!this.data) {
            console.error('ResultWindow: No hay datos para renderizar');
            return;
        }

        console.log('ResultWindow: Renderizando datos:', this.data);

        try {
            // Header información del cliente
            this.updateClientHeader();
            
            // Secciones de análisis
            this.updateAnalysisSections();
            
            // Plan de acción y pronóstico
            this.updateActionPlan();
            this.updateForecast();
            
            console.log('ResultWindow: Renderizado completado exitosamente');
        } catch (error) {
            console.error('ResultWindow: Error durante el renderizado:', error);
            this.showError('Error procesando los datos de análisis');
        }
    }

    updateClientHeader() {
        const { cliente, producto, vendedor, probabilidad, nivelRiesgo, color, fecha } = this.data;

        // Nombre del cliente
        const clientName = document.getElementById('clientName');
        if (clientName) clientName.textContent = cliente || 'Cliente no especificado';

        // Información del producto y vendedor
        const productInfo = document.getElementById('productInfo');
        const vendorInfo = document.getElementById('vendorInfo');
        if (productInfo) productInfo.textContent = producto || 'Producto';
        if (vendorInfo) vendorInfo.textContent = vendedor || 'Vendedor';

        // Indicador de riesgo
        const riskBadge = document.getElementById('riskBadge');
        const riskLevel = document.getElementById('riskLevel');
        if (riskBadge && riskLevel) {
            riskLevel.textContent = nivelRiesgo || 'RIESGO';
            riskBadge.className = `risk-badge ${(nivelRiesgo || '').toLowerCase()}`;
            if (color) {
                riskBadge.style.backgroundColor = this.hexToRgba(color, 0.1);
                riskBadge.style.color = color;
                riskBadge.style.borderColor = this.hexToRgba(color, 0.3);
            }
        }

        // Probabilidad
        const probability = document.getElementById('probability');
        if (probability) probability.textContent = `${probabilidad || 0}%`;

        // Fecha
        const analysisDate = document.getElementById('analysisDate');
        if (analysisDate) {
            const date = new Date(fecha || Date.now());
            analysisDate.textContent = `Análisis generado: ${date.toLocaleDateString()} ${date.toLocaleTimeString()}`;
        }
    }

    updateAnalysisSections() {
        const secciones = this.data.secciones || {};
        
        const sections = [
            { id: 'estadoActual', key: 'estadoActual' },
            { id: 'diagnostico', key: 'diagnostico' },
            { id: 'analisisCliente', key: 'analisisCliente' },
            { id: 'cronologia', key: 'cronologia' },
            { id: 'evaluacion', key: 'evaluacion' },
            { id: 'informacionComunicada', key: 'informacionComunicada' }
        ];

        sections.forEach(({ id, key }) => {
            const element = document.getElementById(id);
            if (element && secciones[key]) {
                if (key === 'cronologia') {
                    element.innerHTML = this.formatTimeline(secciones[key]);
                } else {
                    element.innerHTML = this.formatText(secciones[key]);
                }
            }
        });
    }

    updateActionPlan() {
        const planAccion = this.data.secciones?.planAccion;
        const element = document.getElementById('planAccion');
        
        if (element && planAccion) {
            element.innerHTML = this.formatActionPlan(planAccion);
        }
    }

    updateForecast() {
        const pronostico = this.data.secciones?.pronostico;
        const element = document.getElementById('pronostico');
        
        if (element && pronostico) {
            element.innerHTML = this.formatText(pronostico);
        }
    }

    formatText(text) {
        if (!text) return '';
        
        return text
            .split('\n')
            .map(line => {
                line = line.trim();
                if (!line) return '';
                
                // Formatear líneas con bullets
                if (line.startsWith('•')) {
                    return `<div class="mb-2">• ${line.substring(1).trim()}</div>`;
                }
                
                // Formatear texto en negritas (palabras seguidas de :)
                line = line.replace(/^([^:]+):/g, '<strong>$1:</strong>');
                
                // Destacar palabras importantes
                line = line.replace(/\b(CRÍTICO|URGENTE|ESTRATÉGICO|ALTO|MEDIO|BAJO)\b/g, 
                    '<span class="text-highlight text-bold">$1</span>');
                
                return `<div class="mb-2">${line}</div>`;
            })
            .join('');
    }

    formatTimeline(cronologia) {
        if (!cronologia) return '';
        
        return cronologia
            .split('\n')
            .filter(line => line.trim().startsWith('•'))
            .map(line => {
                const content = line.substring(1).trim();
                const [date, ...rest] = content.split(':');
                const event = rest.join(':').trim();
                
                return `
                    <div class="timeline-item">
                        <strong>${date.trim()}</strong>
                        <div class="text-secondary">${event}</div>
                    </div>
                `;
            })
            .join('');
    }

    formatActionPlan(planAccion) {
        if (!planAccion) return '';
        
        const sections = planAccion.split('\n\n\n\n');
        
        return sections.map(section => {
            const lines = section.split('\n');
            const header = lines[0]?.match(/\[(.*?)\]/);
            const priority = header ? header[1] : '';
            const content = lines.slice(1).join('\n');
            
            let className = 'action-item';
            if (priority.includes('CRÍTICO')) className += ' critical';
            else if (priority.includes('URGENTE')) className += ' urgent';
            else if (priority.includes('ESTRATÉGICO')) className += ' strategic';
            
            return `
                <div class="${className}">
                    <div class="text-bold text-small mb-2">${priority}</div>
                    <div>${this.formatText(content)}</div>
                </div>
            `;
        }).join('');
    }

    renderFallbackContent(htmlContent) {
        // Mostrar contenido HTML directo en caso de que no sea JSON
        const mainContent = document.getElementById('mainContent');
        if (mainContent) {
            mainContent.innerHTML = `
                <div class="fallback-content">
                    <h2>Resultado del Análisis</h2>
                    <div class="content-wrapper">
                        ${htmlContent}
                    </div>
                </div>
            `;
        }
    }

    // Utility methods
    hexToRgba(hex, alpha = 1) {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    showLoading() {
        document.getElementById('loadingState').style.display = 'flex';
        document.getElementById('mainContent').style.display = 'none';
        document.getElementById('errorState').style.display = 'none';
    }

    showMainContent() {
        document.getElementById('loadingState').style.display = 'none';
        document.getElementById('mainContent').style.display = 'block';
        document.getElementById('errorState').style.display = 'none';
    }

    showError(message) {
        document.getElementById('loadingState').style.display = 'none';
        document.getElementById('mainContent').style.display = 'none';
        document.getElementById('errorState').style.display = 'flex';
        
        const errorMessage = document.getElementById('errorMessage');
        if (errorMessage) errorMessage.textContent = message;
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById(type === 'success' ? 'successToast' : 'errorToast');
        const messageEl = document.getElementById(type === 'success' ? 'successMessage' : 'errorToastMessage');
        
        if (toast && messageEl) {
            messageEl.textContent = message;
            toast.classList.add('show');
            
            setTimeout(() => {
                toast.classList.remove('show');
            }, 3000);
        }
    }

    // Action methods
    async copyReport() {
        try {
            const report = this.generateTextReport();
            await navigator.clipboard.writeText(report);
            this.showToast('Reporte copiado al portapapeles');
        } catch (error) {
            console.error('Error copiando reporte:', error);
            this.showToast('Error al copiar el reporte', 'error');
        }
    }

    exportReport() {
        const report = this.generateTextReport();
        const blob = new Blob([report], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `analisis_crm_${this.data?.cliente || 'cliente'}_${new Date().toISOString().split('T')[0]}.txt`;
        a.click();
        
        URL.revokeObjectURL(url);
        this.showToast('Reporte exportado correctamente');
    }

    createNote() {
        const noteContent = this.generateTextReport();
        const subject = `Nota CRM: ${this.data?.cliente} - ${this.data?.producto}`;
        
        // Simular creación de nota (aquí se integraría con el CRM)
        console.log('Creando nota CRM:', { subject, content: noteContent });
        this.showToast('Nota CRM preparada (requiere integración)');
    }

    createTask() {
        const taskContent = this.data?.secciones?.planAccion || 'Seguimiento de cliente';
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 1); // Mañana
        
        // Simular creación de tarea
        console.log('Creando tarea:', { 
            title: `Seguimiento: ${this.data?.cliente}`,
            content: taskContent,
            dueDate: dueDate.toISOString()
        });
        this.showToast('Tarea de seguimiento creada');
    }

    emailReport() {
        const report = this.generateTextReport();
        const subject = `Análisis CRM: ${this.data?.cliente} - ${this.data?.producto}`;
        const body = encodeURIComponent(report);
        
        const mailtoUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${body}`;
        window.open(mailtoUrl);
        this.showToast('Cliente de email abierto');
    }

    generateTextReport() {
        if (!this.data) return 'No hay datos disponibles';
        
        const { cliente, producto, vendedor, probabilidad, nivelRiesgo, fecha, secciones } = this.data;
        
        return `
ANÁLISIS CRM - APP CLOUDE
========================

INFORMACIÓN DEL CLIENTE
----------------------
Cliente: ${cliente}
Producto: ${producto}
Vendedor: ${vendedor}
Probabilidad de Cierre: ${probabilidad}%
Nivel de Riesgo: ${nivelRiesgo}
Fecha de Análisis: ${new Date(fecha).toLocaleString()}

ESTADO ACTUAL
------------
${secciones?.estadoActual || ''}

DIAGNÓSTICO
----------
${secciones?.diagnostico || ''}

ANÁLISIS DEL CLIENTE
-------------------
${secciones?.analisisCliente || ''}

CRONOLOGÍA
---------
${secciones?.cronologia || ''}

EVALUACIÓN
---------
${secciones?.evaluacion || ''}

INFORMACIÓN COMUNICADA
---------------------
${secciones?.informacionComunicada || ''}

PLAN DE ACCIÓN
-------------
${secciones?.planAccion || ''}

PRONÓSTICO
---------
${secciones?.pronostico || ''}

---
Generado por APP CLOUDE CRM
${new Date().toLocaleString()}
        `.trim();
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('ResultWindow: DOM cargado, inicializando controlador');
    new ResultWindowController();
});

// Handle window closing
window.addEventListener('beforeunload', () => {
    console.log('ResultWindow: Cerrando ventana');
});