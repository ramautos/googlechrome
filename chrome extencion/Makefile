# Chrome Extension Development Commands

.PHONY: dev build test lint clean install reload

# Default target
dev: install build reload

# Install dependencies  
install:
	@echo "📦 Installing dependencies..."
	@npm install

# Development with file watching
watch:
	@echo "👀 Starting development mode..."
	@npm run dev

# Build extension
build:
	@echo "🔨 Building extension..."
	@npm run build

# Production build
build-prod:
	@echo "🚀 Building for production..."
	@npm run build:prod

# Run tests
test:
	@echo "🧪 Running tests..."
	@npm run test

# Run linting
lint:
	@echo "🔍 Linting code..."
	@npm run lint

# Validate all
validate:
	@echo "✅ Validating project..."
	@npm run validate

# Clean build artifacts
clean:
	@echo "🧹 Cleaning build artifacts..."
	@npm run clean

# Show reload instructions
reload:
	@echo "🔄 To reload extension:"
	@echo "1. Open chrome://extensions/"
	@echo "2. Find 'APP CLOUDE CRM'"
	@echo "3. Click reload button"

# Quick setup for new developers
setup: install
	@echo "🎯 Setting up development environment..."
	@npm run validate:manifest
	@echo "✅ Setup complete! Run 'make dev' to start developing."

# Help
help:
	@echo "Available commands:"
	@echo "  make dev      - Install deps, build, and show reload info"  
	@echo "  make watch    - Start development with file watching"
	@echo "  make build    - Build extension"
	@echo "  make test     - Run tests"
	@echo "  make lint     - Run linting"
	@echo "  make clean    - Clean build artifacts"
	@echo "  make setup    - Setup development environment"