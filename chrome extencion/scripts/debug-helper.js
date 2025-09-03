#!/usr/bin/env node

/**
 * Chrome Extension Debug Helper
 * Provides debugging utilities and diagnostics
 */

const fs = require('fs');
const path = require('path');

class DebugHelper {
  constructor() {
    this.projectRoot = process.cwd();
    this.manifestPath = path.join(this.projectRoot, 'manifest.json');
  }

  async analyzeExtension() {
    console.log('🔍 Chrome Extension Debug Analysis');
    console.log('==================================');
    
    this.checkManifest();
    this.analyzePermissions();
    this.checkBackgroundScript();
    this.checkContentScripts();
    this.checkPopup();
    this.analyzeWebhooks();
    this.generateDebugReport();
  }

  checkManifest() {
    console.log('\n📋 Manifest Analysis:');
    try {
      const manifest = JSON.parse(fs.readFileSync(this.manifestPath, 'utf8'));
      
      console.log(`✅ Name: ${manifest.name}`);
      console.log(`✅ Version: ${manifest.version}`);
      console.log(`✅ Manifest Version: ${manifest.manifest_version}`);
      
      if (manifest.manifest_version < 3) {
        console.warn('⚠️  Consider upgrading to Manifest v3 for better performance');
      }
      
      return manifest;
    } catch (error) {
      console.error('❌ Manifest error:', error.message);
      return null;
    }
  }

  analyzePermissions() {
    console.log('\n🔐 Permissions Analysis:');
    try {
      const manifest = JSON.parse(fs.readFileSync(this.manifestPath, 'utf8'));
      
      if (manifest.permissions) {
        console.log('Standard permissions:');
        manifest.permissions.forEach(perm => {
          console.log(`  - ${perm}`);
        });
      }
      
      if (manifest.host_permissions) {
        console.log('Host permissions:');
        manifest.host_permissions.forEach(host => {
          console.log(`  - ${host}`);
        });
      }
    } catch (error) {
      console.error('❌ Permission analysis failed:', error.message);
    }
  }

  checkBackgroundScript() {
    console.log('\n⚙️  Background Script Analysis:');
    const backgroundPath = path.join(this.projectRoot, 'background.js');
    
    if (!fs.existsSync(backgroundPath)) {
      console.error('❌ background.js not found');
      return;
    }
    
    const content = fs.readFileSync(backgroundPath, 'utf8');
    
    // Check for common patterns
    const checks = {
      'Event listeners': /chrome\\.runtime\\.on\\w+\\.addListener/g,
      'Storage usage': /chrome\\.storage/g,
      'Tabs API': /chrome\\.tabs/g,
      'Webhook calls': /fetch\(/g,
      'Message passing': /chrome\\.runtime\\.sendMessage/g,
      'Error handling': /catch\(/g
    };
    
    Object.entries(checks).forEach(([name, pattern]) => {
      const matches = content.match(pattern);
      if (matches) {
        console.log(`✅ ${name}: ${matches.length} instances`);
      } else {
        console.log(`⚠️  ${name}: Not found`);
      }
    });
  }

  checkContentScripts() {
    console.log('\n📄 Content Script Analysis:');
    const contentPath = path.join(this.projectRoot, 'content.js');
    
    if (!fs.existsSync(contentPath)) {
      console.warn('⚠️  content.js not found');
      return;
    }
    
    const content = fs.readFileSync(contentPath, 'utf8');
    console.log(`✅ Content script size: ${(content.length / 1024).toFixed(2)}KB`);
    
    // Check for DOM interactions
    const domChecks = {
      'DOM queries': /document\\.querySelector|document\\.getElementById/g,
      'Event listeners': /addEventListener/g,
      'Message passing': /chrome\\.runtime\\.sendMessage/g
    };
    
    Object.entries(domChecks).forEach(([name, pattern]) => {
      const matches = content.match(pattern);
      if (matches) {
        console.log(`✅ ${name}: ${matches.length} instances`);
      }
    });
  }

  checkPopup() {
    console.log('\n🪟 Popup Analysis:');
    const popupHtmlPath = path.join(this.projectRoot, 'popup.html');
    const popupJsPath = path.join(this.projectRoot, 'popup.js');
    const popupCssPath = path.join(this.projectRoot, 'popup.css');
    
    if (fs.existsSync(popupHtmlPath)) {
      console.log('✅ popup.html found');
    }
    
    if (fs.existsSync(popupJsPath)) {
      const jsContent = fs.readFileSync(popupJsPath, 'utf8');
      console.log(`✅ popup.js found (${(jsContent.length / 1024).toFixed(2)}KB)`);
    }
    
    if (fs.existsSync(popupCssPath)) {
      const cssContent = fs.readFileSync(popupCssPath, 'utf8');
      console.log(`✅ popup.css found (${(cssContent.length / 1024).toFixed(2)}KB)`);
    }
  }

  analyzeWebhooks() {
    console.log('\n🔗 Webhook Analysis:');
    const files = ['background.js', 'popup.js', 'content.js'];
    let webhookUrls = new Set();
    
    files.forEach(file => {
      const filePath = path.join(this.projectRoot, file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Extract webhook URLs
        const urlPattern = /https?:\/\/[\w.-]+\/[\w\/-]*/g;
        const matches = content.match(urlPattern);
        
        if (matches) {
          matches.forEach(url => webhookUrls.add(url));
        }
      }
    });
    
    if (webhookUrls.size > 0) {
      console.log('Found webhook URLs:');
      webhookUrls.forEach(url => {
        console.log(`  - ${url}`);
      });
    } else {
      console.log('⚠️  No webhook URLs found');
    }
  }

  generateDebugReport() {
    console.log('\n📊 Debug Commands:');
    console.log('==================');
    console.log('Chrome DevTools debugging:');
    console.log('1. Background script: chrome://extensions/ → Details → Inspect views: background page');
    console.log('2. Popup script: Right-click extension icon → Inspect popup');
    console.log('3. Content script: F12 on any webpage → Console');
    console.log('');
    console.log('Common debugging steps:');
    console.log('- Check chrome://extensions/ for error badges');
    console.log('- Monitor Network tab for webhook failures');
    console.log('- Use chrome.storage.local.get() to inspect stored data');
    console.log('- Add console.log() statements for flow tracing');
    console.log('');
    console.log('Quick fixes:');
    console.log('- npm run lint - Check for code issues');
    console.log('- npm run validate - Validate extension structure');
    console.log('- npm run reload - Helper for development workflow');
  }

  generateStorageDebug() {
    console.log('\n💾 Storage Debug Script:');
    console.log('Copy this to console in chrome://extensions/ (extension background page):');
    console.log(`
// Debug storage contents
chrome.storage.local.get(null, (items) => {
  console.log('All stored data:', items);
  console.log('Storage keys:', Object.keys(items));
  console.log('Storage size (approx):', JSON.stringify(items).length + ' chars');
});

// Clear all storage (use with caution)
// chrome.storage.local.clear(() => console.log('Storage cleared'));
    `);
  }
}

// CLI interface
if (require.main === module) {
  const debug = new DebugHelper();
  const command = process.argv[2] || 'analyze';
  
  switch (command) {
    case 'analyze':
      debug.analyzeExtension();
      break;
    case 'storage':
      debug.generateStorageDebug();
      break;
    default:
      console.log('Available commands: analyze, storage');
  }
}

module.exports = DebugHelper;