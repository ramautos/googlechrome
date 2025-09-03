# Version Manager

Manage Chrome extension versions for $ARGUMENTS with semantic versioning and release automation.

## Task

I'll implement comprehensive version management including:

1. Semantic versioning enforcement and automation
2. Release branch and tag management
3. Changelog generation and maintenance
4. Version synchronization across all files

## Process

I'll follow these steps:

1. Analyze current version state across all files
2. Validate version format and semantic versioning compliance
3. Update version numbers in manifest.json and related files
4. Generate or update changelog with release notes
5. Create git tags and release branches
6. Prepare version-specific deployment artifacts

## Version Operations

### Version Bumping
- **Patch**: Bug fixes and minor improvements (1.0.0 → 1.0.1)
- **Minor**: New features, backwards compatible (1.0.0 → 1.1.0)
- **Major**: Breaking changes, major updates (1.0.0 → 2.0.0)
- **Pre-release**: Beta, alpha, rc versions (1.0.0-beta.1)

### File Synchronization
- Update manifest.json version field
- Sync package.json if present
- Update version in documentation files
- Modify version constants in source code

### Git Integration
- Create annotated git tags
- Generate release branches
- Update version in commit messages
- Merge version updates to main branch

## Version Validation

### Format Compliance
- Semantic versioning (SemVer) validation
- Chrome extension version format compliance
- Version increment logic verification
- Pre-release version handling

### Consistency Checks
- Version consistency across all files
- Dependency version compatibility
- API version requirements validation
- Backwards compatibility verification

## Changelog Management

### Automatic Generation
- Parse git commits since last release
- Categorize changes (features, fixes, breaking)
- Generate structured changelog entries
- Include contributor information

### Manual Enhancement
- Add detailed feature descriptions
- Include migration guides for breaking changes
- Add acknowledgments and credits
- Include performance improvements and metrics

## Configuration Options

### Version Control
- **--type**: Version bump type (patch, minor, major, prerelease)
- **--version**: Specific version number
- **--pre**: Pre-release identifier (alpha, beta, rc)
- **--sync**: Sync version across all files

### Git Operations
- **--tag**: Create git release tag
- **--branch**: Create release branch
- **--commit**: Commit version changes
- **--push**: Push changes to remote repository

### Changelog Options
- **--changelog**: Generate or update changelog
- **--since**: Include changes since specific version
- **--format**: Changelog format (markdown, json, text)
- **--template**: Changelog template customization

## Release Planning

### Version Strategy
- Feature-based versioning alignment
- Release schedule planning
- Backwards compatibility maintenance
- API deprecation timeline

### Branch Management
- Main branch version tracking
- Feature branch version handling
- Hotfix version management
- Release branch lifecycle

### Deployment Coordination
- Version-specific build artifacts
- Environment-specific version tracking
- Rollback version preparation
- Version-based feature flags

## Best Practices

### Semantic Versioning
- Clear breaking change identification
- Feature addition documentation
- Bug fix categorization
- Pre-release version testing

### Release Documentation
- Comprehensive changelog maintenance
- Migration guide preparation
- API change documentation
- Performance impact analysis

### Version Security
- Version history preservation
- Release integrity verification
- Secure version distribution
- Version rollback capabilities

## Version History

### Tracking and Analytics
- Version adoption rates
- Update success metrics
- Rollback frequency analysis
- User feedback correlation

### Maintenance Planning
- End-of-life version identification
- Support timeline planning
- Security update prioritization
- Legacy version maintenance

I'll ensure consistent, well-documented version management aligned with Chrome extension best practices.