# Add user-controlled scan configuration and suppressions

<!-- repo-issue-key: scan-config -->

## Why

Teams need to distinguish required setup from optional local configuration and suppress known, reviewed exceptions.

## Acceptance criteria

- Define a versioned configuration file with a small documented schema.
- Support optional environment names and narrowly scoped finding suppressions.
- Reject unknown or malformed configuration with a clear finding.
- Keep config loading within the selected workspace and do not execute templates.
- Include examples and a migration policy before stabilizing the schema.
