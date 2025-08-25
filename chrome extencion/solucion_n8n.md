# 🛠️ SOLUCIÓN N8N - Limpieza de Datos para Webhook

## 📋 PROBLEMA ACTUAL
El JSON que envías desde n8n tiene caracteres escapados que impiden el procesamiento correcto:
```json
{
  "html": "---\\n\\n# 🎯 **ANÁLISIS ELITE - YOSHIDA**\\n\\n## ⚡ **VERIFICACIÓN ESTRATÉGICA**\\n- [❌] **Financiamiento:** NO - La conversación..."
}
```

## ✅ SOLUCIÓN REQUERIDA
Antes de enviar el webhook, agregar un nodo de **Code/Function** en n8n:

### Paso 1: Agregar nodo "Function" después de generar el análisis

### Paso 2: Código para limpiar los datos:
```javascript
// Limpiar y formatear el contenido HTML
const htmlContent = items[0].json.html;

// Decodificar caracteres escapados
let cleanHtml = htmlContent
  .replace(/\\n/g, '\n')         // Convertir \\n a saltos de línea reales
  .replace(/\\"/g, '"')          // Convertir \\" a comillas reales
  .replace(/\\\\/g, '\\')        // Convertir \\\\ a \ simple
  .replace(/\\t/g, '\t');        // Convertir \\t a tabs reales

// Asegurar formato correcto de JSON
const cleanData = [{
  "html": cleanHtml
}];

return cleanData;
```

### Paso 3: Configurar el nodo HTTP Request (webhook)
```
URL: [Tu URL de webhook de la extensión]
Method: POST  
Body: JSON
Content: {{ $json }}
Headers: 
  - Content-Type: application/json
```

## 🧪 PRUEBA ALTERNATIVA RÁPIDA
Si no puedes modificar n8n ahora, puedes probar enviando directamente desde n8n este JSON limpio:

```json
[
  {
    "html": "---\n\n# 🎯 **ANÁLISIS ELITE - YOSHIDA**\n\n## ⚡ **VERIFICACIÓN ESTRATÉGICA**\n- [❌] **Financiamiento:** NO - La conversación no progresó lo suficiente\n- [✅] **Autoridad decisión:** Cliente con capacidad de decisión\n\n## 📊 **PERFIL COMPLETO DEL LEAD**\n**Cliente:** Yoshida | **Producto:** Vehículo | **Vendedor:** Ray Alvarado\n\n## 🚨 **DIAGNÓSTICO CRÍTICO**\n**DEMORA CRÍTICA EN LA RESPUESTA INICIAL**\n\n## 🕐 **TIMELINE CRÍTICO**\n- 🟢 **13/08 21:06:** Apertura inicial\n- ⚫ **13/08 - 19/08:** Periodo de inacción\n- 🔴 **20/08 00:20:** Pérdida confirmada\n\n## 📊 **SCORECARD**\n### ⭐ **INTERÉS:** [1]⭐\n### 🏆 **EFECTIVIDAD:** [1]⭐\n### 🚨 **RIESGO:** [CRÍTICO]\n\n## 🎯 **PLAN DE ACCIÓN**\n### ⚡ **CRÍTICO:**\n- Responder inmediatamente al cliente\n- Implementar SLA de respuesta\n\n---\n**🤖 Análisis generado:** 2025-08-20 | **📊 Versión:** Elite v2.0"
  }
]
```

## 🎯 RESULTADO ESPERADO
Con la limpieza correcta, la extensión mostrará:
- ✅ Headers con gradientes elegantes
- ✅ Checkboxes con colores correctos  
- ✅ Timeline con puntos de colores
- ✅ Badges y elementos estilizados
- ✅ Fondo blanco limpio sin problemas

## ⚡ ACCIÓN INMEDIATA
1. **Agrega el nodo Function en n8n** con el código de limpieza
2. **Prueba el webhook** con datos limpios
3. **Verifica que la extensión** procese correctamente el Markdown

La app está perfecta, solo necesita datos limpios de n8n! 🚀