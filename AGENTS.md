# RepoReady agent instructions

## Product goal

RepoReady diagnoses local development setup mismatches with concrete evidence and safe next steps. The product is local-first and read-only by default.

## Non-negotiable safety rules

- Never read `.env` or other secret-bearing files. `.env.example` may be read for variable names only; never retain or print values.
- Never install dependencies, run package scripts, start containers, alter files, or access the network during a default scan.
- Do not shell-interpolate repository data. Spawn only fixed, documented version probes with bounded timeouts.
- Resolve all scanned file paths under the user-selected workspace. Ignore symlinks for known config files unless a reviewed change explicitly adds safe support.
- Make unsupported or ambiguous configuration visible instead of silently guessing.
- Keep MCP tools read-only and limited to an explicitly selected workspace root. Reject absolute paths, traversal, and symlinks that resolve outside it.
- GitHub workflows use minimum permissions and do not execute scripts from scanned projects.

## Implementation conventions

- Keep file/process access in adapters and checks deterministic where possible.
- Findings must include a stable code, severity, evidence, and an actionable next step.
- Terminal, JSON, GitHub Actions, and MCP responses must use the same finding model.
- Do not include secret values, credentials, or full environment dumps in logs or reports.
- Update README and the development plan when scope or supported formats change.
- Keep `docs/SUPPORTED_CONFIGS.md`, `docs/FINDINGS.md`, and `schemas/scan-result.v1.schema.json` aligned with scanner behavior; update `docs/SCAN_RESULT_V1.md` for contract changes.
- Keep dependencies small and pin them through `package-lock.json`.
- Add or update automated regression tests for scanner behavior and safety boundaries.
- Run `npm run typecheck` and `npm test` before committing implementation changes.

## Current commands

- `npm run build` — compile the CLI.
- `npm run typecheck` — check TypeScript without emitting files.
- `npm test` — build and run Node’s built-in tests.
- `node dist/cli.js scan --root <path>` — scan a repository after building.
- `node dist/cli.js mcp --root <path>` — start the read-only stdio MCP server for the selected workspace.

## Codex workflow

- Read the development plan before changing product scope.
- Use the requested reasoning depth for the task and record important model/tool choices in the Evidence Pack when preparing competition evidence.
- Do not claim a feature, check, or lifecycle stage is complete until its artifact and acceptance criteria exist.
- Ask before introducing network access, automatic fixes, secret handling, or write-capable MCP/GitHub operations.
