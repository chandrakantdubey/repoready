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
- [x] 26-case regression suite with temporary repository fixtures, environment-policy validation, published JSON Schema validation, installed CLI-bin coverage, and a Windows-specific case
- [ ] Expand fixtures for clean repositories, symlinks, and additional unsupported configuration

## Integrations

- [x] GitHub Actions onboarding docs and sample workflow
- [x] Read-only local MCP server for Codex with workspace boundary checks
- [x] Initial static product page and sample report deployed to GitHub Pages
- [x] Complete end-user install/setup guide and wire it to the released CLI

## Product hardening

- [x] Document supported files, parser limits, finding codes, and JSON result schema v1
- [x] Required, optional, conditional, and ignored environment-variable policy in versioned TOML
- [x] Publish 0.2.0 with a checksummed GitHub tarball and verify the public CLI and MCP install
- [x] Version 2 exact finding suppressions, v1 migration path, and packaged v2 example
- [ ] Broader and explicit file-format support
- [x] Narrowly scoped finding suppressions
- [ ] Cross-platform behavior and diagnostic accuracy review
- [ ] Installation and troubleshooting documentation

## Release

- [x] Publish and smoke-test GitHub CLI release 0.2.0
- [x] Publish and smoke-test GitHub CLI release 0.3.0
- [ ] Confirm npm package name and trusted publisher configuration
- [ ] Publish first npm release with provenance
- [x] Publish the documentation/demo site
- [ ] Complete the Build with Codex Evidence Pack and submission
