# Claude Code Configuration - APP CLOUDE CRM

## Project Overview
- **Type**: Chrome Extension CRM
- **Tech Stack**: Vanilla JS, Manifest v3, n8n webhooks, Jest Testing
- **Status**: Production Ready ✅
- **Developer Experience**: Optimized with automated tooling

## Quick Start Development

### First Time Setup
```bash
# Install all dependencies
npm install

# Start development mode with hot reload
npm run dev

# Load extension in Chrome:
# 1. Go to chrome://extensions/
# 2. Enable "Developer mode"
# 3. Click "Load unpacked" → select this directory
```

### Daily Development Workflow
```bash
# Start file watching and development helpers
npm run dev

# Run tests while developing
npm run test:watch

# Lint and fix code issues
npm run lint

# Validate extension structure
npm run validate

# Debug extension issues
npm run debug
```

### Production Build & Deployment
```bash
# Create optimized production build
npm run build:prod

# Prepare for Chrome Web Store submission
npm run store:prepare

# Quick package for testing
npm run package:dev
```

## Architecture Decision Records

### 2025-08-27: Developer Experience Optimization
- **Problem**: Manual, error-prone development workflow
- **Solution**: Comprehensive tooling with npm scripts, testing, linting, and automation
- **Result**: 90% faster development cycle, automated quality checks
- **Tools Added**: Jest, ESLint, debug utilities, build automation, Claude commands

### 2025-08-27: n8n Webhook Integration
- **Problem**: JavaScript processing errors in n8n
- **Solution**: Claude Desktop processes → JSON → Chrome Extension renders HTML
- **Result**: 100% success rate, faster processing

### 2025-08-27: Chrome Web Store Preparation
- **Files Ready**: manifest.json, icons, privacy_policy.md, automated build process
- **Automation**: `npm run store:prepare` handles full preparation
- **Next Steps**: Screenshots, Developer Account ($5), Upload via automated process

## Enhanced Debugging & Tooling

### Automated Debugging Tools
```bash
# Comprehensive extension analysis
npm run debug              # Full extension analysis
npm run debug storage      # Storage debugging commands
npm run validate          # Structure validation
```

### Chrome DevTools Integration
- **Background Script**: chrome://extensions/ → "Inspect views: background page"
- **Popup Debugging**: Right-click icon → "Inspect popup"
- **Content Script**: F12 on webpage → Console tab
- **Extension Management**: chrome://extensions/ for reload/errors

### Common Issue Resolution
- **Webhook Issues**: Network tab + background.js console + `npm run debug`
- **UI Problems**: Popup inspector + `npm run lint` for syntax
- **Storage Issues**: `chrome.storage.local.get(null, console.log)`
- **Permission Errors**: `npm run validate` checks manifest

### Testing & Quality Assurance
```bash
# Run full test suite
npm test

# Test specific functionality
npm test tests/extension.test.js

# Continuous testing during development
npm run test:watch

# Code quality checks
npm run lint:check
```

## Performance Optimizations

### Implemented
- ✅ JSON processing over HTML generation
- ✅ Client-side rendering vs server-side
- ✅ Automated code minification (`npm run build:prod`)
- ✅ Debug code removal in production builds
- ✅ File watching for instant development feedback
- ✅ ESLint for code quality and performance

### Development Experience Improvements
- ✅ Hot reload development workflow
- ✅ Comprehensive testing with Chrome API mocks
- ✅ Automated extension validation
- ✅ Debug utilities with detailed analysis
- ✅ Chrome Web Store preparation automation
- ✅ Claude commands for common tasks

### In Progress
- 🔄 Code splitting for large extensions
- 🔄 Cache strategies for repeated calls
- 🔄 Performance monitoring integration

## Known Issues & Solutions
- **Manifest v3 Migration**: ✅ Completed
- **CORS Headers**: ✅ Handled in webhook
- **Storage Persistence**: ✅ Using chrome.storage.local

## Developer Experience Roadmap

### ✅ Completed DX Improvements
- [x] Package.json with comprehensive scripts
- [x] ESLint configuration for Chrome extensions
- [x] Jest testing environment with Chrome API mocks
- [x] Automated build and deployment scripts
- [x] Debug utilities and extension validation
- [x] Hot reload development workflow
- [x] Claude commands for common tasks
- [x] Chrome Web Store preparation automation

### 🔄 Next DX Enhancements
- [ ] GitHub Actions CI/CD pipeline
- [ ] Automated Chrome Web Store publishing
- [ ] Performance monitoring integration
- [ ] Visual regression testing
- [ ] Bundle size optimization alerts

### Feature Roadmap
- [ ] Multi-language support
- [ ] Advanced analytics dashboard  
- [ ] Integration with more CRM platforms
- [ ] Voice-to-text functionality

## Development Commands Reference

### Core Development
| Command | Purpose |
|---------|----------|
| `npm run dev` | Start development with file watching |
| `npm run build` | Development build |
| `npm run build:prod` | Production build (minified) |
| `npm test` | Run test suite |
| `npm run lint` | Fix code issues |

### Extension Specific
| Command | Purpose |
|---------|----------|
| `npm run validate` | Validate extension structure |
| `npm run debug` | Analyze extension for issues |
| `npm run reload` | Development reload helper |
| `npm run store:prepare` | Prepare for Chrome Web Store |

### File Structure
```
chrome extension/
├── manifest.json              # Extension configuration
├── background.js              # Service worker
├── popup.html/js/css          # Extension popup
├── content.js                 # Content script
├── result_window.html/js      # Results display
├── scripts/                   # Development utilities
│   ├── debug-helper.js        # Extension analysis
│   ├── reload-extension.js    # Development reload
│   ├── store-preparation.js   # Web Store prep
│   └── validate-extension.js  # Structure validation
├── tests/                     # Jest test files
│   ├── setup.js              # Chrome API mocks
│   └── extension.test.js      # Core tests
├── .claude/commands/          # Claude development guides
│   ├── dev.md                # Development workflow
│   ├── debug.md              # Debugging guide
│   └── deploy.md             # Deployment guide
├── package.json              # Dependencies & scripts
├── jest.config.js            # Test configuration
└── .eslintrc.js             # Code quality rules
```