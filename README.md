# Cloud CRM - Extensión para Google Chrome

## 📋 Descripción

Cloud CRM es una extensión de Google Chrome que permite resumir chats, crear speeches de venta y gestionar un historial de consultas mediante webhooks. Diseñada para ser una herramienta CRM integrada directamente en el navegador con una interfaz moderna y funcional.

## ✨ Características Principales

### 🎯 Funcionalidades Core

1. **Resumir Chat**
   - Envía la URL actual junto con el texto "resumir" al webhook
   - Recibe HTML como respuesta y lo muestra en una ventana de 800x700px

2. **Crear Speech de Venta**
   - Envía la URL actual junto con el texto "crear speech de venta" al webhook
   - Procesa la respuesta HTML y la presenta de forma visual

3. **Historial de Consultas**
   - Despliega las últimas 10 consultas realizadas
   - Permite ver consultas anteriores almacenadas localmente
   - Interfaz de lista desplegable con navegación intuitiva

### 🪟 Ventana de Resumen

Cuando el webhook devuelve HTML, se abre una ventana modal de **800x700 píxeles** que incluye:

#### 4 Botones de Acción:
1. **Crear Tarea** - Envía la descripción del resumen al webhook para crear una tarea
2. **Crear Notas** - Envía la descripción del resumen al webhook para crear notas  
3. **Enviar por Email** - Abre el cliente de email por defecto con el contenido
4. **Copiar** - Copia el contenido del resumen al portapapeles

## 🚀 Instalación

### Opción 1: Desarrollo (Recomendada)
1. Clona o descarga este repositorio
2. Abre Google Chrome
3. Ve a `chrome://extensions/`
4. Activa el "Modo de desarrollador"
5. Haz clic en "Cargar extensión sin empaquetar"
6. Selecciona la carpeta del proyecto
7. Configura tu URL de webhook en `popup.js`

### Opción 2: Empaquetada
1. Empaqueta la extensión desde `chrome://extensions/`
2. Instala el archivo `.crx` generado

## 🔧 Configuración

### 1. Configurar URL del Webhook

**Opción A: Desde la Interfaz (Recomendado)**
1. Haz clic en el botón ⚙️ **Configuración** en la extensión
2. Ingresa la URL de tu webhook
3. Haz clic en 🧪 **Probar Conexión** para verificar
4. Haz clic en 💾 **Guardar** para confirmar la configuración

**Opción B: Manual**
Edita el archivo `popup.js` en la línea 6:
```javascript
let webhookUrl = 'https://tu-webhook-url.com/api'; // Cambiar por tu URL real
```

### 2. Formato de Datos Enviados al Webhook

#### Para "Resumir Chat" y "Crear Speech de Venta":
```json
{
  "accion": "resumir" | "crear speech de venta",
  "url": "https://pagina-actual.com",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

#### Para "Crear Tarea":
```json
{
  "accion": "crear_tarea",
  "descripcion": "Texto extraído del resumen",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

#### Para "Crear Notas":
```json
{
  "accion": "crear_notas", 
  "descripcion": "Texto extraído del resumen",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

### 3. Respuesta Esperada del Webhook

El webhook debe devolver **HTML puro** que será insertado directamente en la ventana de resumen respetando todo su formato.

Ejemplo de respuesta:
```html
<h3>📊 RESUMEN EJECUTIVO</h3>
<div>
  <p><strong>Cliente:</strong> Juan Pérez</p>
  <p><strong>Producto:</strong> Automóvil Toyota</p>
  <p><strong>Fecha:</strong> 2024-01-01</p>
</div>
<h3>💬 DETALLES</h3>
<p>Conversación sobre venta de automóvil...</p>
```

### Ejemplo de implementación (Python/Flask)
```python
from flask import Flask, request, jsonify
import openai

app = Flask(__name__)

@app.route('/webhook', methods=['POST'])
def process_content():
    data = request.json
    content = data.get('content', '')
    action = data.get('action', 'summarize')
    
    if action == 'summarize':
        prompt = f"Resume la siguiente conversación de CRM:\n\n{content}"
    else:  # speech
        prompt = f"Crea un script de venta basado en esta conversación:\n\n{content}"
    
    # Procesar con OpenAI, Claude, etc.
    response = openai.ChatCompletion.create(
        model="gpt-3.5-turbo",
        messages=[{"role": "user", "content": prompt}]
    )
    
    return jsonify({
        "response": response.choices[0].message.content
    })
```

## 📖 Uso

### 1. Navegación
- Navega a cualquier página web que contenga conversaciones o contenido que quieras procesar
- La extensión detectará automáticamente páginas relevantes (mostrará un badge "!")

### 2. Configuración Inicial
1. Haz clic en el ícono de la extensión
2. Haz clic en ⚙️ **Configuración**
3. Ingresa la URL de tu webhook
4. Prueba la conexión y guarda

### 3. Procesamiento
1. Haz clic en el ícono de la extensión
2. Selecciona una de las opciones:
   - 📝 **Resumir Chat**: Para generar un resumen de la conversación
   - 🎯 **Crear Speech de Venta**: Para generar un script de venta
   - 📚 **Historial**: Para ver las últimas 10 consultas
3. Espera el procesamiento (indicador de carga)
4. Revisa el resultado en la sección inferior

### 3. Gestión de resultados
- **Copiar**: Usa el botón "📋 Copiar" para copiar el resultado al portapapeles
- **Limpiar**: Usa el botón "🗑️" para limpiar los resultados
- Los resultados se mantienen hasta que cambies de página o los limpies

## 🎯 Casos de uso

### CRM y Atención al Cliente
- Resumir conversaciones largas con clientes
- Generar scripts de seguimiento personalizados
- Extraer puntos clave de llamadas de ventas

### Soporte Técnico
- Resumir tickets de soporte complejos
- Generar respuestas sugeridas
- Extraer información técnica relevante

### Ventas
- Crear propuestas personalizadas basadas en conversaciones
- Generar scripts de cierre
- Resumir necesidades del cliente

## 🔒 Privacidad y Seguridad

- **Datos locales**: La configuración se guarda localmente en tu navegador
- **Contenido**: El contenido se envía únicamente a tu webhook configurado
- **No tracking**: La extensión no envía datos a terceros
- **Código abierto**: Todo el código es visible y auditable

## 🛠️ Desarrollo

### Estructura del proyecto
```
chrome_extension_agente_ia_crm_v5/
├── manifest.json          # Configuración de la extensión
├── popup.html             # Interfaz principal
├── popup.css              # Estilos
├── popup.js               # Lógica del popup
├── background.js          # Script de fondo
├── content.js             # Script de contenido
├── icon16.png            # Iconos
├── icon32.png
├── icon48.png
├── icon128.png
└── README.md             # Este archivo
```

### Tecnologías utilizadas
- **Manifest V3**: Última versión del sistema de extensiones de Chrome
- **ES6+**: JavaScript moderno
- **CSS3**: Animaciones y gradientes modernos
- **Chrome APIs**: storage, tabs, scripting, runtime

### Personalización
Para personalizar la extensión:

1. **Estilos**: Modificar `popup.css`
2. **Funcionalidad**: Editar `popup.js` y `background.js`
3. **Extracción**: Ajustar `content.js` para sitios específicos
4. **Iconos**: Reemplazar los archivos `.png`

## 🐛 Solución de problemas

### La extensión no funciona
1. Verificar que esté habilitada en `chrome://extensions/`
2. Comprobar que el webhook esté configurado y funcionando
3. Revisar la consola del navegador (F12) para errores

### El webhook no responde
1. Probar la conexión con "Probar Webhook"
2. Verificar que la URL sea correcta y accesible
3. Comprobar que el servidor esté funcionando
4. Revisar los logs del servidor webhook

### No se extrae contenido
1. La página puede usar JavaScript dinámico (esperar a que cargue)
2. Algunos sitios pueden bloquear la extracción
3. Verificar en la consola si hay errores de permisos

### Errores de permisos
- Asegurar que la extensión tenga permisos para la página actual
- Algunos sitios requieren permisos específicos

## 📝 Registro de cambios

### v1.0 (Actual)
- ✅ Extracción automática de contenido
- ✅ Integración con webhook personalizado
- ✅ Interfaz moderna y responsive
- ✅ Detección automática de conversaciones
- ✅ Dos modos: Resumir y Speech de venta
- ✅ Configuración persistente
- ✅ Manejo de errores robusto

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Para contribuir:

1. Fork del repositorio
2. Crear rama para la feature (`git checkout -b feature/nueva-feature`)
3. Commit de los cambios (`git commit -am 'Agregar nueva feature'`)
4. Push a la rama (`git push origin feature/nueva-feature`)
5. Crear Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.

## 📞 Soporte

Para soporte técnico o preguntas:
- Crear un issue en el repositorio
- Revisar la documentación
- Comprobar los logs de la consola del navegador