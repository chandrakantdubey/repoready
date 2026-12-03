# Strengthen Docker Compose diagnostics

<!-- repo-issue-key: compose-diagnostics -->

## Why

Parsing valid YAML is an initial signal, but developers need to catch common Compose configuration mistakes without starting containers.

## Acceptance criteria

- Validate top-level structure and service definitions against supported Compose syntax.
- Detect common references to missing env files or bind-mount paths without opening secret files.
- Never start, build, or pull containers during a normal scan.
- Suppress parser snippets that could reveal configuration values.
- Document where Docker Engine validation is still required.

## Delivered

- Validated the top-level services mapping, service definitions, and the supported shapes of `image`, `build`, `command`, `entrypoint`, `env_file`, and `volumes`.
- Checked required relative env files and relative bind sources using `lstat` only; symlinks, out-of-workspace paths, absolute paths, and unresolved interpolations are not inspected. Referenced contents are never read.
- Added regression coverage for invalid service fields, missing required references, optional env files, existing and named-volume paths, value redaction, and the fact that service commands are not executed.
- Documented the supported subset and the need for Docker Compose validation for engine/interpolation checks.

Verification: all 40 test cases and typecheck passed in the nine-job Linux/macOS/Windows × Node 22/24/26 matrix for [commit `445f8f3`](https://github.com/chandrakantdubey/repoready/commit/445f8f3) ([CI run](https://github.com/chandrakantdubey/repoready/actions/runs/47043023592)).

Implementation: [commit `445f8f3`](https://github.com/chandrakantdubey/repoready/commit/445f8f3).
