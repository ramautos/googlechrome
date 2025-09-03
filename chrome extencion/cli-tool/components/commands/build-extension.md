# Build Extension

Build and package Chrome extension for $ARGUMENTS environment with optimization and validation.

## Task

I'll build and optimize the Chrome extension including:

1. Code minification and optimization
2. Asset compression and optimization
3. Manifest validation and cleanup
4. Chrome Web Store package creation

## Process

I'll follow these steps:

1. Clean previous build artifacts
2. Validate manifest.json and permissions
3. Minify and optimize JavaScript files
4. Compress images and assets
5. Create distribution package with proper structure
6. Generate Chrome Web Store compatible zip

## Build Configurations

### Production Build
- Minify background.js, content.js, popup.js
- Optimize images and reduce file sizes
- Remove development comments and logs
- Validate all required Chrome Web Store assets
- Create signed package for distribution

### Development Build
- Preserve source maps for debugging
- Include development utilities
- Skip heavy optimizations for faster builds
- Maintain readable code structure

### Staging Build
- Moderate optimization level
- Include error tracking
- Preserve some debugging capabilities
- Test production-like environment

## Optimization Features

### Code Optimization
- JavaScript minification with terser
- Remove unused code and dead branches
- Bundle size analysis and reporting
- Performance optimization suggestions

### Asset Optimization
- Image compression (PNG, JPEG optimization)
- Icon generation for multiple sizes
- CSS minification and cleanup
- File size reporting and warnings

### Package Structure
- Chrome Web Store compliant folder structure
- Proper manifest.json validation
- Required files verification
- Privacy policy and store assets inclusion

## Configuration Options

### Build Settings
- **--env**: Target environment (dev, staging, prod)
- **--optimize**: Optimization level (none, basic, aggressive)
- **--zip**: Create zip package for Chrome Web Store
- **--analyze**: Generate bundle analysis report

### Output Options
- **--output**: Build output directory (default: dist/)
- **--name**: Package name template
- **--version**: Override version from manifest
- **--clean**: Clean build directory before build

## Best Practices

### Chrome Web Store Compliance
- Manifest v3 validation
- Permission usage justification
- Content Security Policy compliance
- Store listing requirements verification

### Performance Optimization
- Lazy loading for non-critical resources
- Code splitting for large extensions
- Cache optimization strategies
- Memory usage optimization

### Quality Assurance
- Automated testing before build
- Security vulnerability scanning
- Cross-browser compatibility checks
- Extension store policy compliance

I'll create optimized builds ready for Chrome Web Store submission.