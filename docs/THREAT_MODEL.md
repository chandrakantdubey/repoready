# Threat model

## Assets

- Repository configuration and source paths.
- Environment-variable names and CI findings.
- Developer trust in the diagnostic and its recommendations.
- The integrity of releases and GitHub workflows.

## Trust boundaries

- The selected repository is untrusted input. Files may be malformed, huge, or symlinks.
- Local executables found on `PATH` are external programs. The scanner probes only fixed version commands with a timeout and a reduced environment.
- GitHub Actions may run against a contributor’s pull request. Workflows must not expose secrets or grant write access to the scan job.
- An MCP host supplies the selected workspace path. Future tools must constrain reads to that root and remain read-only.

## Threats and controls

| Threat | Control |
|---|---|
| Secret values appear in output | Never open `.env`; extract only names from `.env.example`; do not include environment values in errors. |
| Malicious project script executes during scan | Do not run package scripts, install hooks, Makefiles, Docker, or arbitrary commands. |
| Path traversal or symlink escapes workspace | Resolve known paths beneath the root and ignore symlinks for config files. |
| Malformed input crashes or hangs the scanner | Use bounded parsers and fixed timeout probes; return explicit findings. |
| CI token allows a pull request to modify the repository | `contents: read`; no write token, secrets, PR comments, or `pull_request_target`. |
| MCP call modifies the workspace | Expose scan/detail tools only; no write-capable tools in the initial integration. |
| Release artifact is not traceable | Use npm trusted publishing with GitHub Actions OIDC and registry provenance when eligible. |

## Out of scope for initial release

This tool is not a malware scanner, dependency vulnerability scanner, secret scanner, sandbox, or proof that a repository is safe to run. It reports configuration evidence and setup mismatches only.
