# Validate Manifest

Comprehensive manifest.json validation for $ARGUMENTS Chrome extension with compliance and optimization checks.

## Task

I'll perform thorough manifest validation including:

1. Manifest v3 compliance verification
2. Permission usage analysis and optimization
3. Chrome Web Store policy compliance
4. Security and performance recommendations

## Process

I'll follow these steps:

1. Parse and validate JSON structure and syntax
2. Verify Manifest v3 compliance and requirements
3. Analyze permissions and host permissions usage
4. Check Chrome Web Store policy compliance
5. Provide optimization recommendations
6. Generate detailed validation report

## Validation Categories

### Structure and Syntax
- Valid JSON format and encoding
- Required fields presence verification
- Field type and format validation
- Nested object structure compliance

### Manifest v3 Compliance
- manifest_version field verification
- Service worker configuration (background)
- Action API usage (vs deprecated browserAction)
- Host permissions vs permissions separation
- Content Security Policy v3 compliance

### Permissions Analysis
- Permission usage justification
- Minimal permission principle compliance
- Host permissions scope analysis
- Optional permissions implementation
- API usage alignment with declared permissions

## Security Validation

### Content Security Policy
- CSP directive validation
- Unsafe inline/eval usage detection
- External resource loading compliance
- Script source restrictions verification

### Permission Security
- Overprivileged extension detection
- Sensitive permission usage analysis
- Host permission scope minimization
- API access security review

### Data Handling
- User data access permissions
- External communication validation
- Storage usage compliance
- Privacy policy alignment

## Chrome Web Store Compliance

### Policy Requirements
- Single purpose policy compliance
- User data handling transparency
- External code policy verification
- Spam and abuse policy adherence

### Content Guidelines
- Appropriate naming and description
- Icon and asset compliance
- Functionality alignment with listing
- Age-appropriate content verification

### Technical Requirements
- Size and performance limits
- API usage compliance
- Update mechanisms validation
- Error handling requirements

## Configuration Options

### Validation Scope
- **--strict**: Strict compliance mode
- **--warnings**: Include warning-level issues
- **--recommendations**: Performance optimization suggestions
- **--security**: Enhanced security analysis

### Output Format
- **--format**: Report format (json, markdown, html, text)
- **--output**: Save report to file
- **--verbose**: Detailed explanation of issues
- **--summary**: Brief validation summary

### Compliance Checks
- **--store**: Chrome Web Store specific validation
- **--enterprise**: Enterprise deployment compliance
- **--privacy**: Privacy policy alignment
- **--accessibility**: Accessibility requirements

## Validation Rules

### Critical Issues
- Invalid JSON syntax
- Missing required fields
- Manifest v2 deprecated features
- Dangerous permissions usage
- CSP policy violations

### Warning Issues
- Unnecessary permissions
- Performance optimization opportunities
- Best practice violations
- Outdated API usage
- Missing recommended fields

### Informational Items
- Optimization suggestions
- Modern API alternatives
- Performance improvements
- Security enhancements
- Usability recommendations

## Optimization Recommendations

### Performance
- Permission minimization suggestions
- Content script optimization
- Background script efficiency
- Resource loading optimization

### Security
- CSP strengthening recommendations
- Permission scope reduction
- Secure communication practices
- Input validation improvements

### User Experience
- Permission request optimization
- Error handling improvements
- Accessibility enhancements
- Internationalization support

## Fix Suggestions

### Automated Fixes
- JSON formatting corrections
- Deprecated field updates
- Permission optimization
- CSP policy improvements

### Manual Fixes
- Complex permission restructuring
- Feature implementation alignment
- Policy compliance requirements
- Security vulnerability resolution

## Best Practices

### Manifest Maintenance
- Regular validation in development
- Version upgrade compatibility
- Permission audit procedures
- Security review processes

### Compliance Monitoring
- Chrome Web Store policy updates
- Browser API deprecation tracking
- Security best practice evolution
- Performance standard changes

### Development Integration
- Pre-commit validation hooks
- CI/CD pipeline integration
- Automated compliance checking
- Regular security audits

I'll provide comprehensive manifest validation with actionable recommendations for compliance and optimization.