# RepoReady

**Find what is stopping a repository from running on your machine.** RepoReady compares a project’s declared setup with the tools available locally and returns the evidence, the likely mismatch, and a safe next step.

RepoReady is local-first. It does not need an account, send scan data to a server, change files, install packages, run project scripts, or start containers during a normal scan.

The CLI checks Node.js and Python declarations, compares local project pins with supported GitHub Actions runtime versions, and diagnoses package-manager, environment-name, and selected Docker Compose setup issues. Scans are local and read-only. See the [supported configuration matrix](docs/SUPPORTED_CONFIGS.md) for exact coverage and limits.

## Quick start

Requirements: Node.js 22.14 or newer.

```sh
npm install
npm test
node dist/cli.js scan --root /path/to/your/project
```

Install the RepoReady 0.6.0 GitHub release artifact:

```sh
npm install --global https://github.com/chandrakantdubey/repoready/releases/download/0.6.0/repoready-env-check-0.6.0.tgz
repoready scan --root /path/to/your/project
```

The output includes a finding code, severity, evidence, and a next step. Use JSON for scripts:

```sh
repoready scan --format json
```

For a guided run with intentional Node.js and Compose issues, see the [demo walkthrough](docs/DEMO_WALKTHROUGH.md).

Use `--strict` to return a failing exit code when the scan finds warnings or errors. Without it, only errors fail the command.

## Current checks

- Compare the active Node.js runtime with exact `.nvmrc`/`.node-version` pins, numeric requests from `.tool-versions`, and npm semver `engines.node` ranges.
- Detect multiple Node.js lockfiles and a mismatch between `packageManager` and the lockfile.
- Compare `.python-version` and `.tool-versions` pins and PEP 440 `project.requires-python` specifiers from `pyproject.toml` with available Python interpreters.
- Compare root project runtime pins/ranges with `actions/setup-node` semver versions/ranges and `actions/setup-python` numeric versions, x-ranges, and simple comparator ranges in `.github/workflows`; simple matrix axes are supported, while moving aliases and dynamic expressions are called out without evaluation.
- Probe each available Python command separately: `python3` and `python` on macOS/Linux; `py -3`, `python`, and `python3` on Windows. Reports name the command and version, and do not guess which interpreter the project will invoke.
- Compare variable **names** from `.env.example` and `.repoready.toml` with the current process environment. Mark names required, optional, conditional, or ignored; values are never included in findings.
- Check common Docker Compose YAML filenames for service structure, selected field shapes, and missing required relative `env_file` or bind-source paths. Compose commands and file contents are never run or read.
- Render terminal, JSON, or GitHub Actions output.

See the [supported configuration matrix](docs/SUPPORTED_CONFIGS.md), [troubleshooting guide](docs/TROUBLESHOOTING.md), [environment policy configuration](docs/CONFIGURATION.md), [finding code registry](docs/FINDINGS.md), and [JSON result schema v1](docs/SCAN_RESULT_V1.md) for exact file coverage, limitations, and the structured output contract.

## Codex MCP

RepoReady can expose the same scanner to Codex through a local, read-only MCP server. After building the project, register it with `codex mcp add` and explicitly select the workspace:

```sh
codex mcp add repoready -- node /absolute/path/to/repoready/dist/cli.js mcp --root /absolute/path/to/project
```

See [MCP setup and workspace boundaries](docs/MCP.md) for the full Codex configuration, available tools, and security behavior.

## GitHub Actions

RepoReady can write a job summary and file annotations with `--format github`. It also reads the target repository's workflow version inputs during a scan to identify local-to-CI runtime drift. See the [copyable RepoReady workflow and exit behavior](docs/GITHUB_ACTIONS.md); the scanner never executes workflows or project scripts.

RepoReady will say when it cannot evaluate a range or configuration. It does not silently treat unsupported syntax as a mismatch.

## Privacy and safety

- `.env` files are never opened. `.env.example` is used only to extract variable names; values are discarded and never displayed.
- Supported metadata content reads are capped at 1 MiB; larger files are skipped with a value-free warning.
- Default scans do not install, execute, or modify project code or configuration.
- Docker Compose files are parsed as YAML and selected relative paths are checked with file metadata only; no referenced file contents are read, no Docker command is run, and no container is started.
- Local scans do not require a network connection after installation.
- The CLI probes Python using fixed `--version` arguments with a short timeout and a reduced environment. Probe order is `python3`, then `python` on macOS/Linux; `py -3`, then `python`, then `python3` on Windows. Every successful command is evaluated independently.

See [Security](SECURITY.md), [Threat model](docs/THREAT_MODEL.md), and [Development plan](docs/DEVELOPMENT_PLAN.md).

See the [supported configuration matrix](docs/SUPPORTED_CONFIGS.md) for exact coverage and limits, and the [validation plan](docs/VALIDATION_PLAN.md) for accuracy and developer-outcome targets. No independent user validation results are claimed yet.

## Project

- Product: RepoReady
- GitHub: [chandrakantdubey/repoready](https://github.com/chandrakantdubey/repoready)
- Live docs/demo: [chandrakantdubey.github.io/repoready](https://chandrakantdubey.github.io/repoready/)
- GitHub Releases: [download the CLI package](https://github.com/chandrakantdubey/repoready/releases)
- npm package: `repoready-env-check` (not published yet)
- License: MIT

## Development

```sh
npm install
npm run typecheck
npm test
node dist/cli.js scan --root .
```

The project plan is milestone-driven. See [`docs/DEVELOPMENT_PLAN.md`](docs/DEVELOPMENT_PLAN.md) and the GitHub issues for current scope and next work.
