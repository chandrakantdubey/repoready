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
