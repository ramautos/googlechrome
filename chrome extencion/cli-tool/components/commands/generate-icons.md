# Generate Icons

Generate Chrome extension icons for $ARGUMENTS with all required sizes and optimizations.

## Task

I'll create comprehensive icon sets including:

1. All required Chrome extension icon sizes
2. Chrome Web Store promotional images
3. Icon optimization and compression
4. Multiple format generation (PNG, ICO, SVG)

## Process

I'll follow these steps:

1. Analyze source image or create base icon design
2. Generate all required Chrome extension icon sizes
3. Create Chrome Web Store promotional images
4. Optimize icons for different display contexts
5. Validate icon quality and compliance
6. Update manifest.json with icon references

## Icon Requirements

### Chrome Extension Icons
- **16x16px**: Extension toolbar icon, favicon
- **48x48px**: Extension management page, permissions dialog
- **128x128px**: Chrome Web Store listing, installation dialog
- **32x32px**: Windows computers (optional)
- **19x19px**: Toolbar icon on older displays
- **38x38px**: Toolbar icon on high-DPI displays

### Chrome Web Store Assets
- **440x280px**: Small promotional tile
- **920x680px**: Large promotional tile
- **1400x560px**: Marquee promotional tile
- **128x128px**: Store listing icon (high quality)

### Additional Formats
- **favicon.ico**: Website integration
- **apple-touch-icon.png**: Mobile bookmarks
- **manifest icons**: PWA compatibility

## Icon Generation Features

### Automatic Sizing
- High-quality downscaling from source image
- Maintain aspect ratio and visual clarity
- Edge sharpening for small sizes
- Anti-aliasing optimization

### Format Optimization
- PNG optimization with pngquant
- Lossless compression techniques
- Transparency preservation
- Color profile optimization

### Design Enhancement
- Background color variants
- Drop shadow and border options
- Rounded corner variants
- Monochrome versions for different contexts

## Configuration Options

### Source Options
- **--source**: Source image file path
- **--design**: Auto-generate from text/logo
- **--template**: Use predefined icon template
- **--colors**: Primary and secondary color scheme

### Generation Settings
- **--sizes**: Specific sizes to generate (default: all required)
- **--format**: Output formats (png, ico, svg)
- **--quality**: Compression quality level
- **--optimize**: Optimization level (none, basic, aggressive)

### Output Options
- **--output**: Output directory for generated icons
- **--manifest**: Update manifest.json automatically
- **--preview**: Generate preview HTML page
- **--report**: Icon quality and size report

## Design Guidelines

### Chrome Extension Standards
- Simple, recognizable design at small sizes
- High contrast for visibility
- Consistent brand identity
- Platform-appropriate styling

### Visual Quality
- Sharp edges at all sizes
- Clear visibility on light and dark backgrounds
- Appropriate color depth and saturation
- Professional appearance for store listing

### Brand Consistency
- Logo integration and brand alignment
- Color scheme consistency
- Typography and design element harmony
- Market positioning appropriate imagery

## Icon Validation

### Technical Validation
- File size optimization verification
- Format compliance checking
- Color depth and profile validation
- Transparency handling verification

### Visual Quality Check
- Clarity at different sizes
- Pixel-perfect alignment
- Color accuracy across displays
- Context-appropriate contrast

### Store Compliance
- Chrome Web Store asset requirements
- Trademark and copyright compliance
- Content policy adherence
- Quality standards verification

## Best Practices

### Design Principles
- Scalable vector-based source when possible
- Test visibility across different backgrounds
- Consider accessibility and color-blind users
- Maintain consistent brand identity

### Technical Standards
- Use PNG format for transparency needs
- Optimize file sizes without quality loss
- Test across different display densities
- Validate on actual Chrome extension installations

### Workflow Integration
- Version control for icon source files
- Automated generation in build process
- Quality assurance in deployment pipeline
- Brand guideline compliance verification

I'll create professional, optimized icon sets that enhance your extension's visual appeal and store presence.