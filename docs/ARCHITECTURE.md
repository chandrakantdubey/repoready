# Architecture

## Current implementation

RepoReady is a Node.js CLI with no server or database. It reads a selected repository’s known configuration files, probes the active Node runtime and each available Python command, and returns one structured `ScanResult`.

```text
CLI command or MCP tool
     │
     ▼
scanWorkspace(root)
     ├── known-file readers (root-bounded; `.tool-versions` is read once)
     ├── Node.js checks
     ├── Python checks
     ├── GitHub Actions runtime parity (`.github/workflows` direct children only)
     ├── versioned RepoReady configuration (.repoready.toml)
     ├── environment-name policy check (.env.example and configured names)
     └── Docker Compose YAML structure and safe relative-reference checks (metadata only)
             │
             ▼
      shared finding model
         ├── terminal
         ├── JSON
         ├── GitHub Actions summary/annotations
         └── MCP structured result over stdio
```

## Design rules

- Checks return findings; they do not print output or mutate the repository.
- Reporters consume the same findings so terminal, JSON, and CI cannot disagree about the underlying result.
- File access is explicit. The scanner does not recurse through the repository; the only nested allowlist is the direct contents of `.github/workflows`.
- Workflow runtime checks parse `actions/setup-node` and `actions/setup-python` YAML inputs as data. Supported numeric versions, static ranges, and simple matrix axes are compared with project pins/ranges; moving aliases and dynamic expressions are never evaluated.
- External probes are fixed commands with a timeout and a reduced environment.
- Python version evidence names the command that produced it; the scanner does not infer which interpreter the project will invoke.
- `.tool-versions` is parsed as data only; RepoReady never starts asdf, mise, or another tool manager.
- Unsupported version syntax is reported as unevaluated, not incorrectly classified as a mismatch.
- Invalid RepoReady policy is an explicit error; the scanner continues with default conditional environment-name behavior and does not apply partial policy.

## Integrations

- **Codex MCP server:** expose `scan_workspace` and `get_finding_details` over local stdio, reusing the same core API and enforcing the configured workspace boundary.
- **GitHub Action:** run the published CLI in a repository workflow, render the GitHub summary, and use no write token.
- **Additional ecosystem checks:** add one bounded adapter at a time, with documentation and fixture-based acceptance cases.

## Data flow

The scan result contains a schema version, ISO timestamp, selected root, detected project labels, findings, and severity counts. Findings contain a stable code, severity, title, detail, evidence, recommendation, and optional source path/line. Schema v1 is published in `schemas/scan-result.v1.schema.json`; breaking field changes require a new schema version. Exact file coverage and finding meanings are maintained in `docs/SUPPORTED_CONFIGS.md` and `docs/FINDINGS.md`.
