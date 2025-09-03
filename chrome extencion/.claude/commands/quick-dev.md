# Quick Development Workflow

Start development in seconds with these optimized commands.

## 🚀 Start Development
```bash
npm start
```
This starts file watching for changes.

## 🔄 Build & Reload 
```bash
npm run build && npm run dev:reload
```
Builds the extension and shows reload instructions.

## 🧪 Test & Lint
```bash
npm run validate
```
Runs linting and tests in one command.

## 📦 Production Build
```bash
npm run build:prod
```
Creates optimized build ready for deployment.

## 🔍 Quick Debug
Open Chrome DevTools → Extensions tab → Find "APP CLOUDE CRM" → Inspect views.

## ⚡ Hot Tips
- Use `npm run test:watch` for continuous testing
- Extension files are in `dist/` after build
- Manifest validation runs automatically on `prepare`