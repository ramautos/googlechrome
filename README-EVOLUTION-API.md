# 🚀 Evolution API + GoHighLevel Integration

## 🎯 DESCRIPCIÓN
Backend completo para integración bidireccional entre WhatsApp (via Evolution API) y GoHighLevel CRM con análisis de IA automático.

## ⚡ FUNCIONALIDADES PRINCIPALES

### 📱 WhatsApp Integration (Evolution API)
- Creación y gestión de instancias WhatsApp
- QR Scanner automático para conexión
- Recepción de mensajes en tiempo real
- Envío de mensajes programados
- Gestión de estado de conexión
- Webhook bidireccional

### 📊 GoHighLevel CRM Integration
- Sincronización automática de contactos
- Creación de conversaciones
- Envío de mensajes desde GHL
- Workflows automáticos
- Tagging inteligente de contactos
- Creación de notas y tareas

### 🤖 Análisis de IA (OpenAI)
- Análisis de sentimientos en mensajes
- Detección de urgencia automática
- Generación de respuestas sugeridas
- Clasificación de intenciones
- Resúmenes de conversaciones

### 📈 Analytics y Reporting
- Métricas de mensajes en tiempo real
- Análisis de sentimientos
- Estadísticas de conversiones
- Dashboard interactivo
- Logs de webhooks

## 🏗️ ARQUITECTURA TÉCNICA

### Backend Stack
- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **Base de Datos:** PostgreSQL 15
- **Cache:** Redis 7
- **Real-time:** Socket.io
- **IA:** OpenAI GPT-4
- **Containers:** Docker + Docker Compose

### APIs Integradas
- **Evolution API:** WhatsApp Business API
- **GoHighLevel API:** CRM automation
- **OpenAI API:** Análisis de IA

## 📁 ESTRUCTURA DEL PROYECTO

```
evolution-api-ghl-integration/
├── server.js                 # Servidor principal Express
├── package.json              # Dependencias y scripts
├── .env                      # Variables de entorno
├── setup-config.js           # Configurador interactivo
├── docker-compose.yml        # Contenedores
├── Dockerfile               # Imagen de la aplicación
│
├── services/                 # Servicios principales
│   ├── evolutionService.js  # API Evolution WhatsApp
│   ├── ghlService.js        # API GoHighLevel
│   └── aiService.js         # Análisis de IA OpenAI
│
├── routes/                   # Endpoints de la API
│   ├── webhooks.js          # Webhooks bidireccionales
│   ├── qrScanner.js         # Gestión instancias WhatsApp
│   ├── dashboard.js         # Dashboard y analytics
│   └── test.js              # Endpoints de prueba
│
├── config/                   # Configuraciones
│   ├── database.js          # PostgreSQL + ORM
│   └── redis.js             # Redis cache
│
├── database/                 # Base de datos
│   └── init.sql             # Schema completo
│
├── scripts/                  # Scripts de utilidad
│   └── run-migrations.js    # Migración automática
│
└── public/                   # Frontend básico
    ├── index.html           # Dashboard web
    ├── qr-scanner.html      # UI para QR WhatsApp
    └── js/
        └── dashboard.js     # Frontend JavaScript
```

## ⚙️ INSTALACIÓN Y CONFIGURACIÓN

### 1. Requisitos Previos
```bash
# Node.js 18+
node --version

# Docker y Docker Compose
docker --version
docker-compose --version
```

### 2. Instalación
```bash
# Clonar proyecto
cd evolution-api-ghl-integration

# Instalar dependencias
npm install

# Configurar credenciales (interactivo)
npm run setup

# Levantar base de datos
npm run docker:up

# Ejecutar migraciones
npm run migrate

# Iniciar servidor desarrollo
npm run dev
```

### 3. Variables de Entorno (.env)
```bash
# Evolution API
EVOLUTION_API_URL=https://your-evolution-api-url.com
EVOLUTION_API_KEY=your-evolution-api-key

# GoHighLevel
GHL_API_URL=https://services.leadconnectorhq.com
GHL_ACCESS_TOKEN=your-ghl-access-token
GHL_LOCATION_ID=your-ghl-location-id

# Database
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=evolution_ghl
POSTGRES_USER=evolution_user
POSTGRES_PASSWORD=evolution_pass

# OpenAI
OPENAI_API_KEY=your-openai-api-key

# Server
PORT=3000
NODE_ENV=development
```

## 🌐 ENDPOINTS PRINCIPALES

### Health Check
```
GET  /health                    # Estado del sistema
```

### WhatsApp Management
```
GET  /api/qr/instance/:name     # Obtener QR para conexión
GET  /api/qr/status/:name       # Estado de instancia
POST /api/qr/disconnect/:name   # Desconectar instancia
```

### Webhooks
```
POST /api/webhooks/evolution    # Webhook desde Evolution API
POST /api/webhooks/ghl          # Webhook desde GoHighLevel
```

### Testing
```
GET  /api/test/health           # Test de conexión
POST /api/test/extension-webhook # Test para Chrome Extension
GET  /api/test/evolution-status # Estado Evolution API
GET  /api/test/ghl-status       # Estado GoHighLevel
```

### Dashboard
```
GET  /api/dashboard/stats       # Estadísticas generales
GET  /api/dashboard/messages    # Últimos mensajes
GET  /api/dashboard/analytics   # Analytics avanzados
```

## 🔄 FLUJO DE DATOS

### 1. Mensaje Entrante WhatsApp
```
WhatsApp → Evolution API → Webhook → Backend → AI Analysis → GHL Contact → GHL Conversation
```

### 2. Mensaje Saliente desde GHL
```
GHL → Webhook → Backend → Evolution API → WhatsApp
```

### 3. Automatización IA
```
Mensaje → AI Analysis → Auto Response → Rules Engine → Actions (Tag, Workflow, Task)
```

## 🗄️ ESQUEMA DE BASE DE DATOS

### Tablas Principales
- **instances:** Instancias WhatsApp
- **contact_mappings:** Mapeo WhatsApp ↔ GHL
- **messages:** Todos los mensajes
- **conversations:** Conversaciones activas
- **webhook_logs:** Logs de webhooks
- **ai_interactions:** Interacciones de IA
- **automation_rules:** Reglas automáticas
- **analytics:** Métricas y estadísticas

### Vistas Analíticas
- **message_stats:** Estadísticas de mensajes
- **daily_analytics:** Analytics diarios
- **sentiment_analysis:** Análisis de sentimientos

## 🚀 DEPLOYMENT

### Docker Production
```bash
# Build imagen
npm run docker:build

# Deploy completo
docker-compose -f docker-compose.prod.yml up -d

# Verificar estado
docker-compose ps
```

### Manual Production
```bash
# Variables de entorno
export NODE_ENV=production
export PORT=3000

# Ejecutar migraciones
npm run migrate

# Iniciar con PM2
pm2 start server.js --name evolution-ghl
```

## 🔧 CONFIGURACIÓN AVANZADA

### Reglas de Automatización
```sql
INSERT INTO automation_rules (rule_name, conditions, actions) VALUES
('Auto-greet', '{"message_count": 1}', '{"send_message": "Hola! Te atenderemos pronto"}'),
('High-urgency', '{"ai_urgency": "high"}', '{"add_to_workflow": "urgent_workflow"}');
```

### Webhooks Personalizados
```javascript
// Webhook personalizado en routes/webhooks.js
router.post('/custom', async (req, res) => {
  // Tu lógica personalizada
});
```

## 🧪 TESTING

### Endpoints de Test
```bash
# Test general
curl http://localhost:3000/health

# Test Evolution API
curl http://localhost:3000/api/test/evolution-status

# Test GoHighLevel
curl http://localhost:3000/api/test/ghl-status
```

### QR Scanner
```
http://localhost:3000/qr-scanner.html
```

## 📊 MONITOREO

### Métricas Clave
- Mensajes procesados por hora
- Tiempo de respuesta promedio
- Tasa de éxito de webhooks
- Conversiones GHL
- Análisis de sentimientos

### Logs
```bash
# Logs en tiempo real
docker-compose logs -f app

# Logs específicos
tail -f logs/combined.log
```

## 🐛 TROUBLESHOOTING

### Error: Evolution API desconectado
```bash
# Verificar configuración
curl -H "apikey: YOUR_KEY" https://your-evolution-api.com/health
```

### Error: GHL unauthorized
```bash
# Verificar token
curl -H "Authorization: Bearer YOUR_TOKEN" https://services.leadconnectorhq.com/contacts/
```

### Error: Base de datos
```bash
# Verificar conexión
psql -h localhost -U evolution_user -d evolution_ghl
```

## 🔄 ACTUALIZACIONES

### Versioning
- **v1.0:** Integración básica WhatsApp + GHL
- **v1.1:** Análisis de IA automático
- **v1.2:** Dashboard y analytics
- **v1.3:** Reglas de automatización

### Migrations
```bash
# Nueva migración
npm run migrate

# Rollback
npm run migrate:rollback
```

---

**🚀 Desarrollado por:** Ray Alvarado  
**🤖 Asistido por:** Claude Code  
**📅 Versión:** 1.0.0  
**🔧 Estado:** Desarrollo  
**🌐 Stack:** Node.js + PostgreSQL + Redis + Docker