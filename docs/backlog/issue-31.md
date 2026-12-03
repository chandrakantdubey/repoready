# Detect local-to-GitHub Actions runtime drift

<!-- repo-issue-key: github-runtime-parity -->

## Why

RepoReady compares the active local Node.js/Python runtime with root-level project metadata, but it does not inspect CI runtime declarations. It therefore misses the user's central case: local and CI runtime versions disagree even when each is internally configured.

## Acceptance criteria

- Read regular `.yml`/`.yaml` files directly under `.github/workflows` as bounded data; do not recurse, execute workflows, contact GitHub, or evaluate expressions.
- Recognize supported `actions/setup-node` semver versions/ranges, `actions/setup-python` numeric/x-range/simple comparator inputs, and direct `matrix.<axis>` references whose axis is a simple scalar list.
- Compare CI declarations with supported root-level runtime pins and project version ranges; report mismatches with workflow file and source line.
- Treat standard project version-file inputs as shared declarations when their paths match supported root-level pin files.
- Report dynamic expressions and unsupported forms as informational/unevaluated rather than guessing.
- Respect file-size, file-count, path-containment, and symlink protections; never include workflow secrets or arbitrary expression text in findings.
- Add synthetic tests for aligned pins, mismatches, matrix matching/missing versions, dynamic values, malformed workflow YAML, size/count limits, secret redaction, and symlink boundaries.
- Document the supported subset, limits, and actionable guidance; keep the finding registry/schema and CLI/JSON/GitHub/MCP output aligned.

## Status

Complete and closed with release 0.6.0. Typecheck passed; the 56-case Python-enabled suite passed with 55 tests and one expected Windows-only skip; all nine cross-platform CI jobs passed. The downloaded GitHub release tarball and portable SHA-256 sidecar verified, and a fresh global install reported both demo workflow mismatches with source lines. [CI](https://github.com/chandrakantdubey/repoready/actions/runs/47063825577), [Pages](https://github.com/chandrakantdubey/repoready/actions/runs/47063825573), [release](https://github.com/chandrakantdubey/repoready/releases/tag/0.6.0), [commit](https://github.com/chandrakantdubey/repoready/commit/0af9432).
