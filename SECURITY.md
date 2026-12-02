# Security policy

RepoReady inspects project metadata without executing project code or collecting environment values.

## Reporting a vulnerability

Please use GitHub’s private vulnerability reporting for this repository when it is enabled. If private reporting is not available, contact the maintainer through GitHub before publishing technical details. Do not open a public issue containing credentials, exploit steps, or private project data.

## Security boundaries

- Scans are read-only by default.
- The scanner does not open .env files or report environment-variable values. It may report variable names and validated runtime versions to explain findings.
- Known metadata files are checked under the selected root; symlinks are rejected and file identity is verified when opened.
- Project scripts, package-manager commands, and containers are not started.
- Python version probes use fixed commands, a reduced environment, two-second timeouts, and bounded output.
- GitHub Actions workflows use read-only permissions for scans, do not persist checkout credentials, and pin actions to full commit SHAs. Dependabot checks action updates weekly.

Report any behavior that crosses these boundaries as a security issue.
