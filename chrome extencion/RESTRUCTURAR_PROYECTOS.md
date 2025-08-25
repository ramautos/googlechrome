# 🗂️ GUÍA PARA SEPARAR PROYECTOS

## 📋 COMANDOS PARA REORGANIZAR

Ejecuta estos comandos en la terminal desde `/Users/rayalvarado/Downloads/`:

```bash
# 1. Crear estructura de carpetas principal
mkdir -p proyectos-ray-alvarado/{chrome-extension-cloude-crm,evolution-api-ghl-integration,documentacion}

# 2. Mover archivos de la extensión Chrome
cd chrome_extension_agente_ia_crm_v5
cp manifest.json popup.html popup.js popup.css background.js content.js ../proyectos-ray-alvarado/chrome-extension-cloude-crm/
cp *.png ../proyectos-ray-alvarado/chrome-extension-cloude-crm/
cp result_window.* ../proyectos-ray-alvarado/chrome-extension-cloude-crm/

# 3. Mover proyecto Evolution API
mv evolution-ghl-integration/* ../proyectos-ray-alvarado/evolution-api-ghl-integration/

# 4. Crear documentación
cp solucion_n8n.md ../proyectos-ray-alvarado/documentacion/
cp README.md ../proyectos-ray-alvarado/documentacion/ 2>/dev/null || echo "README no existe"
```

## 📁 ESTRUCTURA FINAL ESPERADA

```
proyectos-ray-alvarado/
├── chrome-extension-cloude-crm/
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.js
│   ├── popup.css
│   ├── background.js
│   ├── content.js
│   ├── result_window.html
│   ├── result_window.js
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   ├── icon128.png
│   └── README.md (se creará)
│
├── evolution-api-ghl-integration/
│   ├── server.js
│   ├── package.json
│   ├── .env
│   ├── setup-config.js
│   ├── docker-compose.yml
│   ├── services/
│   ├── routes/
│   ├── config/
│   ├── database/
│   ├── scripts/
│   ├── public/
│   └── README.md (se creará)
│
└── documentacion/
    ├── proyecto-overview.md (se creará)
    ├── solucion_n8n.md
    └── README.md
```

## ⚡ SCRIPTS AUTOMATIZADOS

### Para Windows (PowerShell):
```powershell
# Ejecutar desde Downloads/
New-Item -ItemType Directory -Path "proyectos-ray-alvarado\chrome-extension-cloude-crm" -Force
New-Item -ItemType Directory -Path "proyectos-ray-alvarado\evolution-api-ghl-integration" -Force
New-Item -ItemType Directory -Path "proyectos-ray-alvarado\documentacion" -Force

# Copiar extensión Chrome
Copy-Item "chrome_extension_agente_ia_crm_v5\*.js" "proyectos-ray-alvarado\chrome-extension-cloude-crm\"
Copy-Item "chrome_extension_agente_ia_crm_v5\*.html" "proyectos-ray-alvarado\chrome-extension-cloude-crm\"
Copy-Item "chrome_extension_agente_ia_crm_v5\*.css" "proyectos-ray-alvarado\chrome-extension-cloude-crm\"
Copy-Item "chrome_extension_agente_ia_crm_v5\*.json" "proyectos-ray-alvarado\chrome-extension-cloude-crm\"
Copy-Item "chrome_extension_agente_ia_crm_v5\*.png" "proyectos-ray-alvarado\chrome-extension-cloude-crm\"

# Mover Evolution API
Move-Item "chrome_extension_agente_ia_crm_v5\evolution-ghl-integration\*" "proyectos-ray-alvarado\evolution-api-ghl-integration\"
```

### Para Mac/Linux:
```bash
#!/bin/bash
cd /Users/rayalvarado/Downloads/

# Crear estructura
mkdir -p proyectos-ray-alvarado/{chrome-extension-cloude-crm,evolution-api-ghl-integration,documentacion}

# Extensión Chrome
cp chrome_extension_agente_ia_crm_v5/*.{js,html,css,json,png} proyectos-ray-alvarado/chrome-extension-cloude-crm/

# Evolution API
mv chrome_extension_agente_ia_crm_v5/evolution-ghl-integration/* proyectos-ray-alvarado/evolution-api-ghl-integration/

# Documentación
cp chrome_extension_agente_ia_crm_v5/*.md proyectos-ray-alvarado/documentacion/ 2>/dev/null

echo "✅ Proyectos separados exitosamente!"
```

## 🎯 BENEFICIOS DE ESTA ESTRUCTURA

1. **📂 Separación Clara:** Cada proyecto en su propia carpeta
2. **🔍 Fácil Navegación:** No más confusión entre proyectos
3. **📚 Documentación Centralizada:** Docs separadas por proyecto
4. **🚀 Desarrollo Independiente:** Cada proyecto puede evolucionar por separado
5. **🔧 Tooling Específico:** package.json, .gitignore, etc. por proyecto

## 📝 PRÓXIMOS PASOS

1. Ejecutar los comandos de arriba
2. Verificar que los archivos se copiaron correctamente
3. Eliminar la carpeta original `chrome_extension_agente_ia_crm_v5`
4. Crear READMEs específicos para cada proyecto

¿Quieres que ejecute alguno de estos comandos o prefieres hacerlo manualmente?