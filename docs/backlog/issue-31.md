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

Implementation is complete locally for 0.6.0: typecheck and the 56-case Python-enabled regression suite pass (55 passed, one Windows-only case skipped). The cross-platform CI run and public release are pending. The 0.5.0 release does not scan GitHub workflow runtime declarations.
