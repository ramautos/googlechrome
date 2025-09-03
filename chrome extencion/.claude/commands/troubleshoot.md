# Troubleshooting Guide

Quick solutions for common Chrome Extension development issues.

## 🚨 Common Issues

### Extension not loading
1. Check manifest.json syntax: `npm run validate:manifest`
2. Rebuild: `npm run build`
3. Reload in chrome://extensions/

### Tests failing
```bash
# Install missing dependencies
npm install

# Run tests with verbose output
npm run test -- --verbose

# Check if all mocks are working
npm run test:coverage
```

### Build errors
```bash
# Clean and rebuild
npm run clean
npm run build

# Check for syntax errors
npm run lint:check
```

### Hot reload not working
Chrome extensions don't support true hot reload. After changes:
1. `npm run build`
2. Go to chrome://extensions/
3. Click reload button for your extension

## 🛠️ Debug Commands

```bash
# Validate everything
npm run validate

# Check specific file syntax
node -c filename.js

# View detailed package info
npm list --depth=0
```

## 🔍 Extension Debugging

1. **Popup debugging**: Right-click extension icon → Inspect popup
2. **Background script**: chrome://extensions/ → Details → Inspect views
3. **Content script**: F12 in target page → Console