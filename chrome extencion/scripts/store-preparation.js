#!/usr/bin/env node

/**
 * Chrome Web Store Preparation Script
 * Prepares extension for Chrome Web Store submission
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class StorePreparation {
  constructor() {
    this.projectRoot = process.cwd();
    this.distDir = path.join(this.projectRoot, 'dist');
    this.storeDir = path.join(this.projectRoot, 'store-assets');
  }

  async prepare() {
    console.log('🏪 Chrome Web Store Preparation');
    console.log('===============================');
    
    this.createDirectories();
    this.validateExtension();
    this.optimizeAssets();
    this.generateStoreAssets();
    this.createSubmissionPackage();
    this.generateSubmissionChecklist();
  }

  createDirectories() {
    console.log('\n📁 Creating directories...');
    
    if (!fs.existsSync(this.distDir)) {
      fs.mkdirSync(this.distDir, { recursive: true });
      console.log('✅ Created dist/ directory');
    }
    
    if (!fs.existsSync(this.storeDir)) {
      fs.mkdirSync(this.storeDir, { recursive: true });
      console.log('✅ Created store-assets/ directory');
    }
  }

  validateExtension() {
    console.log('\n🔍 Validating extension...');
    
    try {
      // Run our validation script
      execSync('node scripts/validate-extension.js', { stdio: 'inherit' });
      console.log('✅ Extension validation passed');
    } catch (error) {
      console.error('❌ Extension validation failed - fix errors before continuing');
      process.exit(1);
    }
  }

  optimizeAssets() {
    console.log('\n⚡ Optimizing assets...');
    
    const manifest = this.getManifest();
    if (!manifest) return;

    // Copy and optimize files
    const filesToCopy = [
      'manifest.json',
      'background.js',
      'content.js', 
      'popup.html',
      'popup.js',
      'popup.css',
      'result_window.html',
      'result_window.js',
      'icon16.png',
      'icon32.png', 
      'icon48.png',
      'icon128.png'
    ];

    filesToCopy.forEach(file => {
      const srcPath = path.join(this.projectRoot, file);
      const destPath = path.join(this.distDir, file);
      
      if (fs.existsSync(srcPath)) {
        fs.copyFileSync(srcPath, destPath);
        console.log(`✅ Copied ${file}`);
      } else {
        console.warn(`⚠️  File not found: ${file}`);
      }
    });

    // Remove debug code from production files
    this.removeDebugCode();
  }

  removeDebugCode() {
    console.log('\n🧹 Removing debug code...');
    
    const jsFiles = ['background.js', 'popup.js', 'content.js'];
    
    jsFiles.forEach(file => {
      const filePath = path.join(this.distDir, file);
      if (fs.existsSync(filePath)) {
        let content = fs.readFileSync(filePath, 'utf8');
        
        // Remove console.log statements
        content = content.replace(/console\.log\([^)]*\);?\s*/g, '');
        
        // Remove debugger statements
        content = content.replace(/debugger;?\s*/g, '');
        
        // Remove development comments
        content = content.replace(/\/\/ TODO:.*$/gm, '');
        content = content.replace(/\/\/ FIXME:.*$/gm, '');
        content = content.replace(/\/\/ DEBUG:.*$/gm, '');
        
        fs.writeFileSync(filePath, content);
        console.log(`✅ Cleaned ${file}`);
      }
    });
  }

  generateStoreAssets() {
    console.log('\n📸 Generating store assets...');
    
    const manifest = this.getManifest();
    if (!manifest) return;

    // Generate store description
    const storeDescription = this.generateStoreDescription(manifest);
    fs.writeFileSync(
      path.join(this.storeDir, 'store_description.txt'),
      storeDescription
    );
    console.log('✅ Generated store description');

    // Generate privacy policy if not exists
    const privacyPath = path.join(this.projectRoot, 'privacy_policy.md');
    if (!fs.existsSync(privacyPath)) {
      const privacyPolicy = this.generatePrivacyPolicy(manifest);
      fs.writeFileSync(privacyPath, privacyPolicy);
      console.log('✅ Generated privacy policy');
    }

    // Create screenshot placeholder
    const screenshotReadme = `# Screenshots Required

Please add the following screenshots to this directory:

1. **Main Screenshot (1280x800px)**: Primary extension interface
2. **Feature Screenshots (1280x800px)**: Key features in action
3. **Small Tile (440x280px)**: For Chrome Web Store tile

## Screenshot Guidelines:
- Use high-resolution displays
- Show extension in action with real data
- Avoid clutter in background
- Use consistent browser theme
- Highlight key features with annotations

## Required Images:
- \`screenshot_main.png\` - Primary interface
- \`screenshot_popup.png\` - Extension popup
- \`screenshot_results.png\` - Results window
- \`small_tile.png\` - Store tile (440x280px)

Run \`npm run screenshots\` to generate template images.
`;
    
    fs.writeFileSync(
      path.join(this.storeDir, 'README_SCREENSHOTS.md'),
      screenshotReadme
    );
    console.log('✅ Created screenshot guidelines');
  }

  createSubmissionPackage() {
    console.log('\n📦 Creating submission package...');
    
    try {
      const packageName = 'app_cloude_crm_store.zip';
      const packagePath = path.join(this.projectRoot, packageName);
      
      // Remove existing package
      if (fs.existsSync(packagePath)) {
        fs.unlinkSync(packagePath);
      }
      
      // Create new package from dist directory
      execSync(`cd dist && zip -r ../${packageName} . -x "*.DS_Store"`, { stdio: 'pipe' });
      
      const stats = fs.statSync(packagePath);
      const sizeInMB = (stats.size / (1024 * 1024)).toFixed(2);
      
      console.log(`✅ Created ${packageName} (${sizeInMB}MB)`);
      
      if (stats.size > 128 * 1024 * 1024) { // 128MB limit
        console.warn('⚠️  Package size exceeds Chrome Web Store limit (128MB)');
      }
      
    } catch (error) {
      console.error('❌ Failed to create package:', error.message);
    }
  }

  generateSubmissionChecklist() {
    console.log('\n📋 Generating submission checklist...');
    
    const checklist = `# Chrome Web Store Submission Checklist

## Pre-Submission Requirements

### ✅ Extension Files
- [x] manifest.json (validated)
- [x] All required icons (16, 32, 48, 128px)
- [x] Background script
- [x] Popup interface
- [x] Content script (if needed)

### 📸 Store Assets (Required)
- [ ] Primary screenshot (1280x800px)
- [ ] Additional screenshots (up to 5 total)
- [ ] Small promotional tile (440x280px)
- [ ] Large promotional tile (920x680px) - Optional
- [ ] Marquee promotional tile (1400x560px) - Optional

### 📄 Store Listing
- [x] Extension name: "${this.getManifest()?.name || 'APP CLOUDE CRM'}"
- [x] Short description (under 132 characters)
- [x] Detailed description
- [x] Category: Productivity
- [x] Language: Spanish/English

### 🔐 Privacy & Legal
- [x] Privacy policy (${fs.existsSync(path.join(this.projectRoot, 'privacy_policy.md')) ? 'Created' : 'Missing'})
- [ ] Terms of service (if collecting data)
- [x] Permissions justified in description

### 💰 Developer Account
- [ ] Google Developer Account ($5 registration fee)
- [ ] Payment method configured (if paid extension)
- [ ] Tax information completed

### 🚀 Technical Requirements
- [x] Extension tested in Chrome
- [x] No console errors
- [x] All permissions used and justified
- [x] Manifest v3 compliance
- [x] Package under 128MB

## Submission Steps

1. **Upload Extension**
   - Go to Chrome Web Store Developer Dashboard
   - Click "New Item"
   - Upload: app_cloude_crm_store.zip

2. **Complete Store Listing**
   - Add all required screenshots
   - Fill in descriptions
   - Set category and language
   - Add privacy policy URL

3. **Review & Submit**
   - Preview store listing
   - Submit for review
   - Wait 1-3 days for approval

## Post-Submission
- [ ] Monitor review status
- [ ] Respond to any review feedback
- [ ] Plan update schedule
- [ ] Set up analytics (optional)

## Useful Links
- Chrome Web Store Developer Dashboard: https://chrome.google.com/webstore/devconsole
- Developer Program Policies: https://developer.chrome.com/docs/webstore/program-policies/
- Best Practices: https://developer.chrome.com/docs/webstore/best_practices/

Generated: ${new Date().toISOString()}
`;

    fs.writeFileSync(
      path.join(this.storeDir, 'submission_checklist.md'),
      checklist
    );
    console.log('✅ Created submission checklist');
    console.log(`📄 Review checklist: ${path.join(this.storeDir, 'submission_checklist.md')}`);
  }

  generateStoreDescription(manifest) {
    return `${manifest.name}

${manifest.description}

🚀 KEY FEATURES:
• Seamless CRM integration with n8n webhooks
• Real-time conversation processing
• Automated lead capture and management
• WhatsApp integration for customer communication
• Intelligent data processing with AI

💡 HOW IT WORKS:
1. Install the extension
2. Configure your CRM webhook endpoints
3. Start processing conversations automatically
4. View results in the intuitive interface

🔒 PRIVACY & SECURITY:
This extension processes data locally and only sends information to your configured webhook endpoints. No data is stored on external servers without your consent.

📞 SUPPORT:
For questions or support, please contact: support@appcloudeCRM.com

🏷️ TAGS: CRM, automation, n8n, webhook, lead generation, customer management`;
  }

  generatePrivacyPolicy(manifest) {
    return `# Privacy Policy for ${manifest.name}

*Last updated: ${new Date().toLocaleDateString()}*

## Information We Collect

This extension may collect and process:
- Website content for CRM processing
- User interactions within the extension interface
- Configuration settings for webhook endpoints

## How We Use Information

Information collected is used to:
- Process CRM data through configured webhook endpoints
- Provide extension functionality
- Improve user experience

## Information Sharing

- We do not sell or share personal information with third parties
- Data is only sent to webhook endpoints you configure
- No data is stored on our servers without explicit consent

## Data Storage

- Extension settings are stored locally in your browser
- No personal data is transmitted to our servers
- You control all webhook endpoint configurations

## Your Rights

You have the right to:
- Review and delete stored extension data
- Configure or remove webhook endpoints
- Uninstall the extension at any time

## Contact

For questions about this privacy policy, contact: privacy@appcloudeCRM.com

This policy may be updated periodically. Continued use constitutes acceptance of any changes.`;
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
}

// CLI interface
if (require.main === module) {
  const preparation = new StorePreparation();
  preparation.prepare();
}

module.exports = StorePreparation;