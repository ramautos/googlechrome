# Chrome Extension Development Commands

Quick development commands for the APP CLOUDE CRM extension.

## Setup Development Environment

```bash
# Install dependencies
npm install

# Start development mode with file watching
npm run dev

# Lint code
npm run lint
```

## Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run specific test file
npm test tests/extension.test.js
```

## Building & Packaging

```bash
# Development build
npm run build

# Production build (minified, optimized)
npm run build:prod

# Package for development testing
npm run package:dev

# Prepare for Chrome Web Store
npm run store:prepare
```

## Debugging

```bash
# Run extension validator
npm run validate

# Debug helper with extension analysis
npm run debug

# Debug storage operations
npm run debug storage
```

## Chrome Extension Development Tips

1. **Load Extension in Chrome**:
   - Go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select this directory

2. **Debug Background Script**:
   - Go to `chrome://extensions/`
   - Click "Inspect views: background page"

3. **Debug Popup**:
   - Right-click extension icon
   - Select "Inspect popup"

4. **Debug Content Script**:
   - Open DevTools on any webpage
   - Console will show content script logs

5. **Hot Reload**:
   - Use `npm run dev` for file watching
   - Manually reload extension after changes
   - Or click reload button in `chrome://extensions/`

## Common Issues & Solutions

- **Permission denied**: Check manifest permissions
- **CORS errors**: Verify webhook CORS headers  
- **Storage not persisting**: Use `chrome.storage.local`
- **Content script not injecting**: Check matches patterns

## File Structure

```
chrome extencion/
├── manifest.json          # Extension configuration
├── background.js          # Service worker (Manifest v3)
├── popup.html/js/css      # Extension popup interface
├── content.js             # Content script injection
├── result_window.html/js  # Results display window
├── scripts/               # Development utilities
├── tests/                 # Jest test files
└── .claude/commands/      # Claude development commands
```