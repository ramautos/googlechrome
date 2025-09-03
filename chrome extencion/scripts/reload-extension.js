#!/usr/bin/env node

/**
 * Simple Chrome Extension Reload Helper
 */

console.log(`
🔄 Extension Reload Helper

Para recargar la extensión:
1. Abre Chrome → Extensiones (chrome://extensions/)
2. Encuentra "APP CLOUDE CRM"
3. Haz clic en el botón de recarga ↻

💡 Tip: Usa Ctrl+R en la página de extensiones para recargar rápidamente

✅ Archivos copiados a dist/ - la extensión está lista para recargar
`);

// Simple file copy for development
const { execSync } = require('child_process');

try {
  execSync('npm run copy-files', { stdio: 'inherit' });
} catch (error) {
  console.log('⚠️  Error copiando archivos, ejecuta: npm run build');
}