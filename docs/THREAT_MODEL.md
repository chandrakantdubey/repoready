# Threat model

## Assets

- Repository configuration and source paths.
- Environment-variable names and CI findings.
- Developer trust in the diagnostic and its recommendations.
- The integrity of releases and GitHub workflows.

## Trust boundaries

- The selected repository is untrusted input. Files may be malformed, huge, or symlinks.
- `.repoready.toml` is untrusted configuration. It is parsed as data, never executed, and accepts only versioned environment-name policies and exact finding suppressions.
- Local executables found on `PATH` are external programs. The scanner probes only fixed version commands with a timeout and a reduced environment.
- GitHub Actions may run against a contributor’s pull request. Workflows must not expose secrets or grant write access to the scan job.
- The MCP server receives one selected workspace root at startup. Tool paths are relative to it, resolved before scanning, and rejected if they traverse or resolve outside it.

## Threats and controls

| Threat | Control |
|---|---|
| Secret values appear in output | Never open `.env`; read only variable names from `.env.example` and `.repoready.toml`; do not include environment values or parser snippets in errors. |
| Malicious project script executes during scan | Do not run package scripts, install hooks, Makefiles, Docker, or arbitrary commands. |
| Path traversal or symlink escapes workspace | Validate each MCP subpath against the canonical selected root and reject paths that resolve outside it; ignore symlinks for known config files. |
| Malformed input crashes or hangs the scanner | Catch JSON/TOML/YAML parse failures, suppress parser snippets, and bound Python probes; explicit limits on known-file sizes remain a hardening follow-up. |
| Invalid or conflicting policy silently changes environment results | Validate the complete `.repoready.toml` policy before use; emit an error and apply none of it when invalid. |
| A broad suppression hides unrelated or blocking findings | Version 2 requires an exact finding code and root-level file; unknown codes are rejected, and errors cannot be suppressed. Suppression reasons are required but are not echoed into reports. |
| CI token allows a pull request to modify the repository | `contents: read`; no write token, secrets, PR comments, or `pull_request_target`. |
| MCP call modifies the workspace | Expose scan/detail tools only, marked read-only; no write-capable tools exist in the integration. |
| Release artifact is not traceable | Publish versioned GitHub Release tarballs with a SHA-256 sidecar; use npm trusted publishing with GitHub Actions OIDC and provenance when eligible. |

## Out of scope for initial release

This tool is not a malware scanner, dependency vulnerability scanner, secret scanner, sandbox, or proof that a repository is safe to run. It reports configuration evidence and setup mismatches only.
