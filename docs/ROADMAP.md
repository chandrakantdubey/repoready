# Roadmap

This is a dependency-ordered roadmap, not a calendar schedule. We will move to the next phase when its exit criteria are met.

## Foundation — in progress

- [x] Public product plan and safety boundaries
- [x] CLI foundation and shared finding model
- [x] Node.js runtime checks and Python PEP 440 interpreter checks
- [x] Package-manager/lockfile consistency check
- [x] `.env.example` names-only check
- [x] Docker Compose YAML parsing without starting containers
- [x] Terminal, JSON, and GitHub Actions output
- [x] 17-case regression suite with temporary repository fixtures and installed CLI-bin coverage
- [ ] Expand fixtures for clean repositories, symlinks, and additional unsupported configuration

## Integrations

- [x] GitHub Actions onboarding docs and sample workflow
- [x] Read-only local MCP server for Codex with workspace boundary checks
- [x] Initial static product page and sample report deployed to GitHub Pages
- [ ] Complete end-user install/setup guide and wire it to the released CLI

## Product hardening

- [ ] Broader and explicit file-format support
- [ ] Configurable ignore/optional-variable rules
- [ ] Cross-platform behavior and diagnostic accuracy review
- [ ] Stable JSON schema documentation
- [ ] Installation and troubleshooting documentation

## Release

- [ ] Confirm npm package name and trusted publisher configuration
- [ ] Publish first npm release with provenance
- [ ] Publish the documentation/demo site
- [ ] Complete the Build with Codex Evidence Pack and submission
