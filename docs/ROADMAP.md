# Roadmap

This is a dependency-ordered roadmap, not a calendar schedule. We will move to the next phase when its exit criteria are met.

## Foundation — complete for the current submission scope

- [x] Public product plan and safety boundaries
- [x] CLI foundation and shared finding model
- [x] Node.js runtime checks and Python PEP 440 interpreter checks
- [x] Package-manager/lockfile consistency check
- [x] `.env.example` names-only check
- [x] Docker Compose structure and selected service-field checks plus relative env_file/bind-source existence checks, without reading referenced contents or starting containers
- [x] Terminal, JSON, and GitHub Actions output
- [x] 44-case regression suite with 23 checked-in synthetic repositories, including `.tool-versions` exact/alias/fallback/conflict/line cases, bounded reads, redaction, schema, path, and MCP boundaries; local typecheck and Python-enabled suite passed
- [x] Expand fixtures for clean repositories, supported mismatches, unsupported syntax, malformed files, missing tools, secret-shaped values, and symlink/path boundaries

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
- [ ] Extend file-format support beyond the explicit subset documented for the current submission release (future product work)
- [x] Compare local runtime declarations with GitHub Actions setup-node/setup-python versions, including supported ranges and static matrices; 0.6.0 is released and verified in the [nine-job CI matrix](https://github.com/chandrakantdubey/repoready/actions/runs/47063825577) and [release](https://github.com/chandrakantdubey/repoready/releases/tag/0.6.0); [issue #31](https://github.com/chandrakantdubey/repoready/issues/31)
- [ ] Measure runtime parity precision/recall and developer diagnosis time against explicit targets; [issue #32](https://github.com/chandrakantdubey/repoready/issues/32)
- [x] Add numeric Node.js and Python pin support for the shared `.tool-versions` format used by asdf and mise; all nine cross-platform CI jobs passed
- [x] Narrowly scoped finding suppressions
- [x] Cross-platform Python discovery, source-path, environment-name, and MCP boundary acceptance matrix
- [x] Privacy, file-path, process-probe, bounded metadata-read, and workflow supply-chain hardening; full-SHA action pins and secret-redaction coverage verified in the nine-job matrix
- [x] Docker Compose service-structure and safe local-reference diagnostics; full Compose Engine validation remains out of scope
- [x] Installation and troubleshooting documentation

## Release

- [x] Publish and smoke-test GitHub CLI release 0.2.0
- [x] Publish and smoke-test GitHub CLI release 0.3.0
- [x] Publish and verify synchronized GitHub CLI release 0.4.0
- [x] Publish and verify synchronized GitHub CLI release 0.5.0 with `.tool-versions` support and SHA-256 sidecar
- [x] Publish and verify GitHub CLI release 0.6.0 with local-to-CI runtime parity and portable SHA-256 sidecar
- [x] Publish the documentation/demo site
- [x] Prepare the Build with Codex Evidence Pack and non-personal form fields
- [ ] Participant enters personal identity fields and submits the official form

## Optional post-submission distribution

- [ ] Confirm npm package name and trusted publisher configuration
- [ ] Publish the npm package with provenance after OIDC setup; this is not required for the challenge because the GitHub tarball is the runnable release
