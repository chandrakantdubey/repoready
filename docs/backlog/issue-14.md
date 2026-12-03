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

The remaining bounded-read gap was tracked separately in [issue #29](https://github.com/chandrakantdubey/repoready/issues/29).
