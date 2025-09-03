# Setup Git Hooks

Automate quality checks with Git hooks.

## 🎯 Quick Setup
Run this to setup automatic validation:

```bash
# Setup pre-commit hook
cat > .git/hooks/pre-commit << 'EOF'
#!/bin/sh
echo "🔍 Running pre-commit checks..."
npm run pre-commit
if [ $? -ne 0 ]; then
  echo "❌ Pre-commit checks failed. Commit blocked."
  exit 1
fi
echo "✅ Pre-commit checks passed"
EOF

chmod +x .git/hooks/pre-commit
```

## 🚀 What it does
- Runs ESLint to check code quality
- Validates manifest.json syntax  
- Ensures clean commits

## ⚡ Manual run
```bash
npm run pre-commit
```

This runs the same checks that will happen automatically on commit.

## 🛠️ Customize
Edit package.json `pre-commit` script to add/remove checks.