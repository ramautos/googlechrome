# Test Extension

Run comprehensive testing suite for $ARGUMENTS Chrome extension including unit, integration, and compliance tests.

## Task

I'll execute thorough testing covering:

1. Extension functionality and API integration
2. Manifest validation and permissions testing
3. Cross-browser compatibility verification
4. Performance and security testing

## Process

I'll follow these steps:

1. Set up testing environment with Chrome headless
2. Run manifest and permissions validation
3. Execute functionality tests for all extension components
4. Perform integration tests with n8n webhooks
5. Conduct performance and memory leak testing
6. Generate comprehensive test reports

## Testing Categories

### Unit Tests
- Background script functionality
- Content script injection and communication
- Popup UI interactions and state management
- Storage operations (chrome.storage.local)
- Message passing between components

### Integration Tests
- n8n webhook communication testing
- Chrome API interaction validation
- Extension lifecycle event handling
- Cross-tab communication verification
- External service integration testing

### Compliance Tests
- Manifest v3 compliance verification
- Content Security Policy validation
- Permission usage justification
- Chrome Web Store policy compliance
- Privacy and security requirements

## Testing Tools

### Automated Testing
- Jest for unit testing JavaScript functions
- Puppeteer for Chrome automation and E2E testing
- Chrome DevTools Protocol for extension testing
- Lighthouse for performance auditing

### Manual Testing Automation
- Extension loading and unloading tests
- Permission grant/deny scenario testing
- Error handling and recovery validation
- User workflow simulation

### Security Testing
- Content script injection safety
- XSS vulnerability scanning
- Data sanitization verification
- Secure communication validation

## Configuration Options

### Test Scope
- **--unit**: Run only unit tests
- **--integration**: Run integration tests only
- **--e2e**: Execute end-to-end testing
- **--compliance**: Chrome Web Store compliance tests

### Test Environment
- **--browser**: Target browser (chrome, chromium, edge)
- **--headless**: Run tests in headless mode
- **--coverage**: Generate code coverage reports
- **--verbose**: Detailed test output and logging

### Performance Testing
- **--performance**: Run performance benchmarks
- **--memory**: Memory usage and leak detection
- **--load**: Load testing with multiple tabs
- **--network**: Network condition simulation

## Test Scenarios

### Extension Lifecycle
- Extension installation and setup
- First-time user experience testing
- Extension update and migration testing
- Uninstallation cleanup verification

### Feature Testing
- CRM data capture and processing
- Webhook communication with n8n
- User interface responsiveness
- Data persistence and retrieval

### Error Handling
- Network failure scenarios
- Invalid webhook responses
- Permission denial handling
- Storage quota exceeded scenarios

## Best Practices

### Test Coverage
- Minimum 80% code coverage requirement
- Critical path 100% coverage
- Edge case and error scenario testing
- Cross-platform compatibility verification

### Performance Standards
- Extension load time under 200ms
- Memory usage below 50MB baseline
- Webhook response time under 2 seconds
- UI responsiveness maintained under load

### Security Validation
- Input sanitization verification
- Secure data transmission testing
- Permission minimization validation
- Content script isolation testing

I'll provide comprehensive testing with detailed reports and actionable recommendations.