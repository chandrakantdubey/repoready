# Security policy

RepoReady is designed to inspect project metadata without executing project code or collecting secrets.

## Reporting a vulnerability

Please use GitHub’s private vulnerability reporting for this repository when it is enabled. If private reporting is not available, contact the maintainer through GitHub before publishing technical details. Do not open a public issue containing credentials, exploit steps, or private project data.

## Security boundaries

- Scans are read-only by default.
- The scanner does not open `.env` files or print environment values.
- Project scripts and containers are not started.
- Python version probes use fixed commands, bounded timeouts, and a reduced environment.
- GitHub Actions workflows should use least-privilege permissions and avoid secrets.

Report any behavior that crosses these boundaries as a security issue.
