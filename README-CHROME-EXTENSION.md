# 📱 Chrome Extension - APP CLOUDE CRM

## 🎯 DESCRIPCIÓN
Extensión de Chrome para análisis automático de conversaciones y generación de contenido usando IA a través de webhooks.

## ⚡ FUNCIONALIDADES PRINCIPALES

### 🔄 Botones Principales
- **📝 Resumir Chat:** Envía la URL actual al webhook para análisis
- **🎤 Crear Speech de Venta:** Genera propuestas comerciales personalizadas

### 🎨 Modal Expandible (800x600px)
- Procesamiento automático de Markdown → HTML
- Conversión de checkboxes `[✅]` y `[❌]` con estilos
- Gradientes y estilos profesionales para headers
- Badges de estado y elementos visuales

### 📋 4 Botones Post-Análisis
- **📋 Crear Nota:** Envía contenido para crear nota en CRM
- **✅ Crear Tarea:** Envía contenido para crear tarea en CRM  
- **📋 Copiar:** Copia contenido al portapapeles
- **📧 Enviar Email:** Abre cliente de email con contenido

### 📚 Sistema de Historial
- Almacena últimas 10 consultas en localStorage
- Click en historial para reabrir análisis previos
- Badge con contador de consultas guardadas

## 🔧 MEJORAS IMPLEMENTADAS

### 🔄 Sistema de Reintentos
- 3 intentos automáticos para webhooks fallidos
- Tiempo de espera progresivo: 2s, 4s, 6s
- Detección inteligente de errores no recuperables

### 📊 Estados de Carga Avanzados
- Loader con barra de progreso visual
- Diferentes tipos: `normal`, `retry`, `processing`
- Botón de cancelar para operaciones largas
- Feedback visual en botones principales
- Contador de tiempo real

### 🛡️ Manejo de Errores Robusto
- Validación de URLs de webhook
- Detección de páginas no procesables (`chrome://`, etc.)
- Mensajes de error contextuales
- Sugerencias automáticas de solución

### 📈 Estadísticas Automáticas
- Métricas de rendimiento de webhooks
- Duración de respuestas
- Tasa de éxito/error
- Almacenamiento de últimas 100 estadísticas

## 📁 ARCHIVOS PRINCIPALES

```
chrome-extension-cloude-crm/
├── manifest.json           # Configuración de la extensión
├── popup.html             # UI principal del popup
├── popup.js               # Lógica principal (MEJORADA)
├── popup.css              # Estilos de la interfaz
├── background.js          # Service worker para webhooks
├── content.js             # Script de contenido para páginas
├── result_window.html     # Ventana de resultados (legacy)
├── result_window.js       # Script ventana resultados (legacy)
└── icons/                 # Iconos de la extensión
    ├── icon16.png
    ├── icon32.png  
    ├── icon48.png
    └── icon128.png
```

## ⚙️ CONFIGURACIÓN

### 1. Cargar en Chrome
1. Abrir `chrome://extensions/`
2. Activar "Modo desarrollador"
3. Click "Cargar extensión sin empaquetar"
4. Seleccionar carpeta `chrome-extension-cloude-crm`

### 2. Configurar Webhook
1. Click en icono de extensión
2. Click "⚙️ Configuración"
3. Ingresar URL del webhook (ej: `https://tu-servidor.com/webhook`)
4. Click "🧪 Probar Conexión"
5. Click "💾 Guardar"

## 🔗 FORMATO DE WEBHOOK

### Request (Resumir)
```
"resumir https://example.com/page"
```

### Request (Otras acciones)
```json
{
  "accion": "crear speech de venta",
  "url_completa": "https://example.com/page",
  "timestamp": "2025-01-20T10:00:00.000Z",
  "user_agent": "Mozilla/5.0...",
  "extension_version": "1.0.0"
}
```

### Response Esperada
```json
[{
  "html": "# 🎯 **ANÁLISIS**\\n\\n## ⚡ **RESUMEN**\\n- [✅] **Item 1:** Descripción\\n- [❌] **Item 2:** Descripción"
}]
```

## 🎨 ESTILOS SOPORTADOS

El sistema convierte automáticamente Markdown a HTML con estilos:

### Headers
```markdown
# 🎯 **TÍTULO PRINCIPAL**     → <h1 class="analisis-h1">
## ⚡ **SUBTÍTULO**            → <h2 class="analisis-h2">
```

### Checkboxes
```markdown
- [✅] **Item correcto**       → <div class="checkbox-item success">
- [❌] **Item incorrecto**     → <div class="checkbox-item error">  
```

### Timeline
```markdown
- 🟢 **Estado:** Activo       → <div class="timeline-item success">
- 🔴 **Error:** Problema      → <div class="timeline-item error">
```

### Badges
```markdown
[CRÍTICO]                     → <span class="badge badge-critical">
[ALTO]                        → <span class="badge badge-high">
```

## 🧪 TESTING

### Webhook de Prueba
Para testing, puedes usar esta URL temporal:
```
https://httpbin.org/post
```

### Datos de Prueba
```json
[{
  "html": "---\\n\\n# 🎯 **ANÁLISIS DE PRUEBA**\\n\\n## ⚡ **ESTADO**\\n- [✅] **Conexión:** Exitosa\\n- [✅] **Formato:** Correcto\\n\\n**🎉 ¡Todo funciona perfectamente!**"
}]
```

## 🔄 FLUJO DE USO

1. **Usuario abre extensión** → Popup 380x600px
2. **Click "Resumir Chat"** → Validación + Webhook + Loader
3. **Webhook responde** → Procesamiento Markdown → Modal 800x600px  
4. **Usuario ve análisis** → 4 botones disponibles
5. **Click botón acción** → Webhook específico + Feedback
6. **Guardado automático** → Historial + Estadísticas

## 🐛 TROUBLESHOOTING

### Error: "URL del webhook no válida"
- Verificar que la URL empiece con `http://` o `https://`
- Probar la URL en el navegador

### Error: "No se puede procesar esta página"  
- La extensión no funciona en páginas `chrome://`
- Cambiar a una página web normal

### Error de red después de reintentos
- Verificar conexión a internet
- Comprobar que el servidor del webhook esté funcionando
- Revisar configuración de CORS en el servidor

## 📊 MÉTRICAS DE RENDIMIENTO

- **Tiempo típico de respuesta:** 2-8 segundos
- **Tasa de éxito esperada:** >95%
- **Tamaño de popup:** 380x600px → 800x600px (expandido)
- **Límite de historial:** 10 consultas recientes
- **Límite de estadísticas:** 100 registros

---

**🚀 Desarrollado por:** Ray Alvarado  
**🤖 Asistido por:** Claude Code  
**📅 Versión:** 1.0.0  
**🔧 Estado:** Producción