# Debug Chrome Extension

Comprehensive debugging guide for APP CLOUDE CRM extension issues.

## Quick Debug Commands

```bash
# Validate extension structure
npm run validate

# Analyze extension with detailed report
npm run debug

# Check storage operations
npm run debug storage

# Lint code for issues
npm run lint:check
```

## Common Debug Scenarios

### 1. Extension Not Loading

**Symptoms**: Extension doesn't appear in chrome://extensions/

**Debug Steps**:
```bash
# Check manifest validity
npm run validate

# Look for syntax errors
npm run lint:check
```

**Common Causes**:
- Invalid manifest.json syntax
- Missing required files
- Incorrect file permissions

### 2. Background Script Errors

**Symptoms**: Error badge on extension in chrome://extensions/

**Debug Steps**:
1. Go to `chrome://extensions/`
2. Click "Inspect views: background page"
3. Check Console for errors

**Common Issues**:
- Uncaught exceptions
- Invalid Chrome API usage
- Network request failures

### 3. Popup Not Working

**Symptoms**: Clicking extension icon does nothing

**Debug Steps**:
1. Right-click extension icon
2. Select "Inspect popup"
3. Check Console and Network tabs

**Common Issues**:
- JavaScript errors in popup.js
- CSS blocking popup display
- Missing popup.html file

### 4. Content Script Not Injecting

**Symptoms**: Content script functionality not working on pages

**Debug Steps**:
1. Open DevTools on target page
2. Check Console for content script logs
3. Verify matches patterns in manifest.json

**Common Issues**:
- Incorrect matches patterns
- Content script errors
- CSP blocking script execution

### 5. Webhook Integration Issues

**Symptoms**: Data not being sent to webhook endpoints

**Debug Steps**:
```bash
# Check webhook URLs and network requests
npm run debug
```

1. Open Chrome DevTools
2. Go to Network tab
3. Try webhook operation
4. Check for failed requests

**Common Issues**:
- CORS errors from webhook server
- Invalid webhook URL format
- Network connectivity issues
- Authentication failures

### 6. Storage Issues

**Symptoms**: Settings not persisting, data loss

**Debug Console Commands**:
```javascript
// Check all stored data
chrome.storage.local.get(null, console.log);

// Check specific key
chrome.storage.local.get('webhookUrl', console.log);

// Clear all storage
chrome.storage.local.clear();

// Check storage quota
chrome.storage.local.getBytesInUse(null, console.log);
```

## Advanced Debugging

### Performance Issues

```bash
# Check extension bundle size
npm run build
ls -la dist/

# Profile memory usage in DevTools
# Use Performance tab to identify bottlenecks
```

### Security Issues

```bash
# Validate manifest security
npm run validate

# Check for CSP violations in Console
# Look for "Content Security Policy" errors
```

### Extension Permissions

```javascript
// Check if permission is granted
chrome.permissions.contains({
  permissions: ['activeTab']
}, (result) => {
  console.log('Permission granted:', result);
});

// Request additional permissions
chrome.permissions.request({
  permissions: ['tabs'],
  origins: ['https://example.com/*']
});
```

## Debug Output Examples

### Successful Extension Load
```
✅ Extension: APP CLOUDE CRM v1.0.0
✅ All required extension files present
✅ Background script: 5 event listeners
✅ Webhook URLs: 2 endpoints found
```

### Common Error Patterns
```
❌ manifest.json missing required field: version
⚠️  popup.js has 8 console.log statements
❌ Background script not found: background.js
⚠️  Using broad host permissions
```

## Emergency Recovery

### Extension Broken - Quick Fix
```bash
# Restore from git
git checkout HEAD -- manifest.json background.js popup.js

# Validate and reload
npm run validate
# Then reload extension in chrome://extensions/
```

### Reset All Data
```javascript
// Clear all extension data
chrome.storage.local.clear(() => {
  console.log('All data cleared');
  chrome.runtime.reload();
});
```

## Debug Logging Best Practices

### Add Debug Logging
```javascript
// Use console.group for organized logging
console.group('Webhook Processing');
console.log('URL:', webhookUrl);
console.log('Payload:', payload);
console.groupEnd();

// Use different log levels
console.info('Info message');
console.warn('Warning message');
console.error('Error message');
```

### Remove Debug Code for Production
```bash
# Build removes console.log automatically
npm run build:prod
```

## Contact & Support

If debugging steps don't resolve the issue:

1. Check Chrome extension documentation
2. Verify n8n webhook configuration  
3. Test with minimal example
4. Review recent code changes in git log

Remember: Most extension issues are related to:
- Manifest configuration (40%)
- Permission errors (25%)
- Webhook/network issues (20%)  
- Content script injection (15%)