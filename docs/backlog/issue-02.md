# Add automated coverage with representative repository fixtures

<!-- repo-issue-key: automated-coverage -->

## Why

Environment diagnostics must be repeatable across supported operating systems and distinguish real mismatches from unsupported configuration.

## Acceptance criteria

- Add fixture repositories for clean setups, supported mismatches, unsupported syntax, malformed files, and missing tools.
- Verify finding code, severity, source location, recommendation, and exit code.
- Include secret-shaped values in fixtures and assert that reports never expose them.
- Include symlink and path-boundary cases where the operating system supports them.
- Run the suite from CI without executing scripts from fixture repositories.

## Delivered

- Added 19 checked-in synthetic fixture repositories and a manifest-driven regression test for exact finding codes, severity, source paths, recommendations, CLI exit behavior, and secret redaction.
- Covered Node.js runtime/pin/engine cases; Python clean, mismatch, unsupported, malformed, and missing-runtime cases; environment-template redaction; Compose parsing; and invalid RepoReady configuration.
- Added a symlinked metadata-file boundary check. Existing MCP integration coverage checks traversal, absolute paths, and symlinked workspace escapes where supported.
- The fixture scan reads repository metadata only; a dedicated regression case confirms package scripts are not executed.
- Verified all 36 test cases across Linux/macOS/Windows and Node 22/24/26, with Python 3.12 installed in CI: [run 46852189406](https://github.com/chandrakantdubey/repoready/actions/runs/46852189406).
- Implementation: [commit 7d9d09d](https://github.com/chandrakantdubey/repoready/commit/7d9d09d).
