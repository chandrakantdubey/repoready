# Add automated coverage with representative repository fixtures

<!-- repo-issue-key: automated-coverage -->

## Why

Environment diagnostics must be repeatable across supported operating systems and distinguish real mismatches from unsupported configuration.

## Acceptance criteria

- Add fixture repositories for clean setups, each supported mismatch, unsupported syntax, malformed files, and missing tools. The initial seven-case suite is a baseline; this issue stays open until the full matrix is covered.
- Verify finding code, severity, source location, recommendation, and exit code.
- Include secret-shaped values in fixtures and assert that reports never expose them.
- Include symlink and path-boundary cases where the operating system supports them.
- Run the suite from CI without executing scripts from fixture repositories.
