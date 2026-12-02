# Architecture

## Current implementation

RepoReady is a Node.js CLI with no server or database. It reads a selected repository’s known configuration files, probes the active Node runtime and each available Python command, and returns one structured `ScanResult`.

```text
CLI arguments
     │
     ▼
scanWorkspace(root)
     ├── known-file readers (root-bounded, regular files only)
     ├── Node.js checks
     ├── Python checks
     ├── environment-name check (.env.example only)
     └── Docker Compose YAML check (parse only)
             │
             ▼
      shared finding model
         ├── terminal
         ├── JSON
         └── GitHub Actions summary/annotations
```

## Design rules

- Checks return findings; they do not print output or mutate the repository.
- Reporters consume the same findings so terminal, JSON, and CI cannot disagree about the underlying result.
- File access is explicit. The scanner does not recurse through the repository.
- External probes are fixed commands with a timeout and a reduced environment.
- Python version evidence names the command that produced it; the scanner does not infer which interpreter the project will invoke.
- Unsupported version syntax is reported as unevaluated, not incorrectly classified as a mismatch.

## Planned extension points

- **MCP adapter:** expose scan and finding-detail operations over local stdio, reusing the same core API.
- **GitHub Action:** run the published CLI in a repository workflow, render the GitHub summary, and use no write token.
- **Additional ecosystem checks:** add one bounded adapter at a time, with documentation and fixture-based acceptance cases.

## Data flow

The scan result contains an ISO timestamp, selected root, detected project labels, findings, and severity counts. Findings contain a stable code, severity, title, detail, evidence, recommendation, and optional source path/line. The JSON schema will be versioned before external consumers rely on it.
