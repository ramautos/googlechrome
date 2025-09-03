# Deploy Extension

Automate Chrome Web Store deployment for $ARGUMENTS with version management and rollback capabilities.

## Task

I'll automate the complete deployment process including:

1. Pre-deployment validation and testing
2. Chrome Web Store API integration
3. Version management and release notes
4. Deployment monitoring and rollback procedures

## Process

I'll follow these steps:

1. Validate extension build and compliance
2. Update version numbers and release metadata
3. Upload to Chrome Web Store using API
4. Monitor deployment status and approval process
5. Configure post-deployment monitoring
6. Prepare rollback procedures if needed

## Deployment Stages

### Pre-Deployment Validation
- Run complete test suite
- Validate Chrome Web Store compliance
- Check API quotas and limits
- Verify deployment credentials and permissions

### Staging Deployment
- Deploy to limited test group
- Monitor for critical issues
- Collect performance metrics
- Validate webhook integrations

### Production Deployment
- Full Chrome Web Store release
- Enable automatic updates for users
- Monitor adoption rates and feedback
- Track performance and error metrics

## Deployment Configuration

### Chrome Web Store API
- Developer dashboard integration
- Automated package upload
- Release notes and changelog management
- Phased rollout configuration

### Version Management
- Semantic versioning enforcement
- Automatic version bumping
- Git tag creation and management
- Release branch management

### Monitoring Setup
- Error tracking and alerting
- Performance monitoring integration
- User adoption metrics
- Feedback and review monitoring

## Configuration Options

### Deployment Settings
- **--environment**: Target environment (staging, production)
- **--rollout**: Rollout percentage (gradual release)
- **--auto-approve**: Wait for manual approval or auto-submit
- **--backup**: Create deployment backup

### Version Control
- **--version**: Specify version number
- **--increment**: Auto-increment version (patch, minor, major)
- **--tag**: Create git release tag
- **--notes**: Release notes file or message

### Monitoring Options
- **--track**: Enable deployment tracking
- **--alerts**: Configure error rate alerts
- **--metrics**: Performance monitoring setup
- **--feedback**: User feedback collection

## Deployment Strategies

### Blue-Green Deployment
- Maintain two identical environments
- Switch traffic between versions
- Instant rollback capabilities
- Zero-downtime deployments

### Canary Deployment
- Release to small percentage of users
- Monitor metrics and feedback
- Gradually increase rollout percentage
- Automatic rollback on issues

### Feature Flags
- Progressive feature enablement
- A/B testing capabilities
- Risk-free feature rollouts
- User segment targeting

## Rollback Procedures

### Automatic Rollback
- Error rate threshold monitoring
- Performance degradation detection
- User complaint volume tracking
- Critical bug detection

### Manual Rollback
- Emergency rollback commands
- Previous version restoration
- User notification procedures
- Data migration considerations

## Best Practices

### Deployment Safety
- Comprehensive pre-deployment testing
- Staged rollout procedures
- Real-time monitoring and alerting
- Quick rollback capabilities

### Release Management
- Semantic versioning compliance
- Comprehensive release notes
- Backwards compatibility verification
- Migration script preparation

### Monitoring and Metrics
- Key performance indicator tracking
- User experience monitoring
- Error rate and crash reporting
- Adoption and usage analytics

I'll ensure safe, monitored deployments with comprehensive rollback capabilities.