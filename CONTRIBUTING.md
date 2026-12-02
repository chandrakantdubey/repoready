# Contributing

RepoReady is being developed in public. The current focus is a safe, evidence-first setup scan for Node.js, Python, and Docker Compose projects.

## Before changing scope

1. Read [`AGENTS.md`](AGENTS.md), [`docs/DEVELOPMENT_PLAN.md`](docs/DEVELOPMENT_PLAN.md), and the relevant issue.
2. Keep new checks read-only and attach a source of truth to every finding.
3. Do not read secret values, run repository scripts, start containers, or make automatic repairs during a default scan.
4. Update documentation when adding or changing supported configuration formats.

## Local workflow

```sh
npm install
npm run typecheck
npm test
node dist/cli.js scan --root /path/to/a/sample/project
```

Scanner changes must include regression coverage. The suite uses Node’s built-in test runner and temporary fixture repositories; it never executes fixture scripts or starts containers.

## Pull requests

- Keep changes focused and explain the user-visible behavior.
- Include the finding code, evidence source, and remediation behavior for new diagnostics.
- Never include real credentials or `.env` files in commits, fixtures, screenshots, or logs.
- State what you built and what you verified in the pull request template.
