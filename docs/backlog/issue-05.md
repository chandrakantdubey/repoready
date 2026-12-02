# Add explicit required and optional environment-variable policy

<!-- repo-issue-key: env-variable-policy -->

## Why

An `.env.example` file may contain optional variables, so reporting every unset name can create noise.

## Acceptance criteria

- Define how a project marks a variable required, optional, or conditional.
- Compare variable names only; never read `.env` or echo values.
- Support a documented ignore/allowlist mechanism.
- Keep missing optional variables non-blocking.
- Add clear evidence to each report without printing template values.
