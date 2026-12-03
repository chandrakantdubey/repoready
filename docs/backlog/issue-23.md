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

The metadata file-size follow-up is tracked in [issue #29](https://github.com/chandrakantdubey/repoready/issues/29). Python commands resolved through PATH remain external programs by design.

Verification: 37 test cases and typecheck pass in the nine-job Linux/macOS/Windows × Node 22/24/26 matrix for commit [`2d228af`](https://github.com/chandrakantdubey/repoready/commit/2d228af) ([CI run](https://github.com/chandrakantdubey/repoready/actions/runs/46864891636)).

Disposition: acceptance criteria are complete. Bounded metadata reads are delivered separately; Python executables resolved through PATH remain external programs by design.
