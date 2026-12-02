# Audit scanner privacy and path boundaries

<!-- repo-issue-key: security-audit -->

## Why

RepoReady inspects local project metadata and may run in CI, so it must preserve its read-only and secret-safe promise as checks expand.

## Acceptance criteria

- Review every file reader and process probe for root containment, symlink handling, timeout, and environment inheritance.
- Ensure errors never include raw configuration lines or environment values.
- Review GitHub workflows for token scope, untrusted pull request behavior, and dependency pinning.
- Review future MCP tools for workspace restriction and side effects.
- Update the threat model with new boundaries and residual risks.

## Audit record

The audit found that several invalid or unsupported version settings and package-manager values were copied into findings. The scanner now emits fixed explanations and only reports recognized package-manager names. Synthetic canaries cover terminal, JSON, GitHub, and MCP output.

Known metadata reads now reject symlinks and verify the opened file identity; POSIX opens also use no-follow/nonblocking flags. Python probes are fixed-command calls with a reduced environment, a two-second timeout, and a 1 KiB output cap.

All workflow actions are pinned to official commit SHAs, checkout credentials are not persisted, scan permissions remain read-only, and Dependabot tracks action updates weekly.

Residual: metadata file size limits are not enforced yet, and Python commands resolved through PATH remain external programs.

Local verification: 37 test cases, 36 passing with one Windows-only skip; typecheck passes. Cross-platform CI for this audit change is pending.
