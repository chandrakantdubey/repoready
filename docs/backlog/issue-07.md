# Add a read-only MCP server for Codex

<!-- repo-issue-key: mcp-server -->

## Why

Developers should be able to ask Codex to inspect a setup issue and reason from RepoReady’s actual findings.

## Acceptance criteria

- Provide a local stdio MCP server with `scan_workspace` and `get_finding_details` tools.
- Limit reads to a user-selected repository root and reuse the core scan API.
- Do not expose write, install, shell, network, or container-start tools.
- Return structured findings and clear tool errors for invalid paths.
- Document Codex configuration and show the connection in the demo.
