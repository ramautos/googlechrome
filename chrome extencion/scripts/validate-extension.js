#!/usr/bin/env node

/**
 * Chrome Extension Validator
 * Validates extension structure and identifies potential issues
 */

const fs = require('fs');
const path = require('path');

class ExtensionValidator {
  constructor() {
    this.projectRoot = process.cwd();
    this.errors = [];
    this.warnings = [];
    this.info = [];
  }

  validate() {
    console.log('🔍 Validating Chrome Extension Structure');
    console.log('========================================');
    
    this.validateManifest();
    this.validateRequiredFiles();
    this.validateIcons();
    this.validateScripts();
    this.validatePermissions();
    this.validateContentSecurity();
    
    this.generateReport();
  }

  validateManifest() {
    const manifestPath = path.join(this.projectRoot, 'manifest.json');
    
    if (!fs.existsSync(manifestPath)) {
      this.errors.push('manifest.json is missing');
      return;
    }

    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      
      // Required fields
      const requiredFields = ['manifest_version', 'name', 'version'];
      requiredFields.forEach(field => {
        if (!manifest[field]) {
          this.errors.push(`manifest.json missing required field: ${field}`);
        }
      });

      // Version check
      if (manifest.manifest_version < 3) {
        this.warnings.push('Using Manifest v2 - consider upgrading to v3');
      }

      // Name validation
      if (manifest.name && manifest.name.length < 3) {
        this.warnings.push('Extension name is very short');
      }

      // Description
      if (!manifest.description) {
        this.warnings.push('Missing description in manifest');
      } else if (manifest.description.length < 10) {
        this.warnings.push('Description is very short');
      }

      this.info.push(`Extension: ${manifest.name} v${manifest.version}`);
      
    } catch (error) {
      this.errors.push(`Invalid manifest.json: ${error.message}`);
    }
  }

  validateRequiredFiles() {
    const manifest = this.getManifest();
    if (!manifest) return;

    // Check background script
    if (manifest.background) {
      const bgScript = manifest.background.service_worker || manifest.background.scripts?.[0];
      if (bgScript && !fs.existsSync(path.join(this.projectRoot, bgScript))) {
        this.errors.push(`Background script not found: ${bgScript}`);
      }
    }

    // Check popup files
    if (manifest.action?.default_popup || manifest.browser_action?.default_popup) {
      const popupHtml = manifest.action?.default_popup || manifest.browser_action?.default_popup;
      if (!fs.existsSync(path.join(this.projectRoot, popupHtml))) {
        this.errors.push(`Popup HTML not found: ${popupHtml}`);
      }
    }

    // Check content scripts
    if (manifest.content_scripts) {
      manifest.content_scripts.forEach((script, index) => {
        script.js?.forEach(jsFile => {
          if (!fs.existsSync(path.join(this.projectRoot, jsFile))) {
            this.errors.push(`Content script not found: ${jsFile}`);
          }
        });
        
        script.css?.forEach(cssFile => {
          if (!fs.existsSync(path.join(this.projectRoot, cssFile))) {
            this.warnings.push(`CSS file not found: ${cssFile}`);
          }
        });
      });
    }
  }

  validateIcons() {
    const manifest = this.getManifest();
    if (!manifest) return;

    const iconSizes = ['16', '32', '48', '128'];
    const missingIcons = [];
    
    iconSizes.forEach(size => {
      const iconFile = `icon${size}.png`;
      if (!fs.existsSync(path.join(this.projectRoot, iconFile))) {
        missingIcons.push(iconFile);
      }
    });

    if (missingIcons.length > 0) {
      this.warnings.push(`Missing icon files: ${missingIcons.join(', ')}`);
    }

    // Check if icons are defined in manifest
    if (!manifest.icons) {
      this.warnings.push('No icons defined in manifest');
    }
  }

  validateScripts() {
    const jsFiles = ['background.js', 'popup.js', 'content.js'];
    
    jsFiles.forEach(file => {
      const filePath = path.join(this.projectRoot, file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Check for console.log (should be warnings in production)
        const consoleLogsCount = (content.match(/console\.log/g) || []).length;
        if (consoleLogsCount > 5) {
          this.warnings.push(`${file} has ${consoleLogsCount} console.log statements (consider removing for production)`);
        }

        // Check for debugger statements
        if (content.includes('debugger')) {
          this.warnings.push(`${file} contains debugger statements`);
        }

        // Check for TODO comments
        const todoCount = (content.match(/TODO|FIXME|HACK/gi) || []).length;
        if (todoCount > 0) {
          this.info.push(`${file} has ${todoCount} TODO/FIXME comments`);
        }

        // Check for proper error handling
        const tryBlocks = (content.match(/try\s*\{/g) || []).length;
        const catchBlocks = (content.match(/catch\s*\(/g) || []).length;
        if (tryBlocks > catchBlocks) {
          this.warnings.push(`${file} has try blocks without corresponding catch blocks`);
        }
      }
    });
  }

  validatePermissions() {
    const manifest = this.getManifest();
    if (!manifest) return;

    // Check for excessive permissions
    const sensitivePermissions = [
      'tabs', 'activeTab', 'history', 'bookmarks', 
      'cookies', 'storage', 'background', 'webNavigation'
    ];

    const usedPermissions = manifest.permissions || [];
    const sensitiveUsed = usedPermissions.filter(perm => 
      sensitivePermissions.includes(perm)
    );

    if (sensitiveUsed.length > 3) {
      this.warnings.push(`Using many sensitive permissions: ${sensitiveUsed.join(', ')}`);
    }

    // Check host permissions
    const hostPerms = manifest.host_permissions || [];
    if (hostPerms.includes('*://*/*') || hostPerms.includes('<all_urls>')) {
      this.warnings.push('Using broad host permissions - consider limiting to specific domains');
    }
  }

  validateContentSecurity() {
    const manifest = this.getManifest();
    if (!manifest) return;

    // Check for inline scripts in HTML files
    const htmlFiles = ['popup.html', 'options.html'];
    
    htmlFiles.forEach(file => {
      const filePath = path.join(this.projectRoot, file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        
        if (content.includes('<script>') && !content.includes('src=')) {
          this.errors.push(`${file} contains inline scripts (not allowed in Manifest v3)`);
        }
        
        if (content.includes('onclick=') || content.includes('onerror=')) {
          this.errors.push(`${file} contains inline event handlers (not allowed in Manifest v3)`);
        }
      }
    });
  }

  getManifest() {
    const manifestPath = path.join(this.projectRoot, 'manifest.json');
    if (!fs.existsSync(manifestPath)) return null;
    
    try {
      return JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    } catch {
      return null;
    }
  }

  generateReport() {
    console.log('\n📊 Validation Report:');
    console.log('===================');
    
    if (this.errors.length > 0) {
      console.log('\n❌ ERRORS:');
      this.errors.forEach(error => console.log(`  - ${error}`));
    }
    
    if (this.warnings.length > 0) {
      console.log('\n⚠️  WARNINGS:');
      this.warnings.forEach(warning => console.log(`  - ${warning}`));
    }
    
    if (this.info.length > 0) {
      console.log('\n💡 INFO:');
      this.info.forEach(info => console.log(`  - ${info}`));
    }
    
    console.log('\n📋 Summary:');
    console.log(`Errors: ${this.errors.length}`);
    console.log(`Warnings: ${this.warnings.length}`);
    console.log(`Info: ${this.info.length}`);
    
    if (this.errors.length === 0) {
      console.log('\n✅ Extension structure is valid!');
    } else {
      console.log('\n🚨 Please fix errors before publishing');
    }
  }
}

// CLI interface
if (require.main === module) {
  const validator = new ExtensionValidator();
  validator.validate();
}

module.exports = ExtensionValidator;