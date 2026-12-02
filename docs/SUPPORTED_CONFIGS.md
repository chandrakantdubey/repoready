# Supported project configuration

RepoReady reads a short allowlist of files from the selected project root. It does not recurse through subdirectories. A known configuration file that is itself a symlink is ignored. Unsupported files are left untouched and are not treated as errors.

The optional [`.repoready.toml` version 1 or 2 policy](CONFIGURATION.md) can mark environment names required, optional, or ignored. Version 2 also supports exact code-and-file suppressions for warning and informational findings.

## Node.js

| File | What RepoReady reads | Current limits |
|---|---|---|
| `.repoready.toml` | Version 1/2 environment lists; version 2 exact finding suppressions | Unknown keys are rejected. Suppressions require a known warning/info code, one root-level file, and a reason. See [configuration policy](CONFIGURATION.md). |
| `package.json` | JSON `engines.node` semver range and `packageManager` name | JSONC is not accepted. Only the manager name is compared; lockfile contents are not parsed. A manager without a recognized lockfile mapping may be reported as a mismatch. |
| `.nvmrc`, `.node-version` | First line as a numeric version, optionally prefixed with `v` | Major, major/minor, and major/minor/patch pins are compared. Moving aliases such as `node` and `lts/*` are reported as not evaluated. |
| `package-lock.json`, `npm-shrinkwrap.json`, `pnpm-lock.yaml`, `yarn.lock`, `bun.lock`, `bun.lockb` | Presence of known root-level lockfiles | Contents and lockfile versions are not validated. Multiple files and a declared-manager mismatch are reported. |

The runtime being checked is the Node.js process running RepoReady.

## Python

| File | What RepoReady reads | Current limits |
|---|---|---|
| `.python-version` | First line as a numeric version, optionally prefixed with `v` | Major, major/minor, and major/minor/patch pins are compared. Aliases and ranges are reported as not evaluated. |
| `pyproject.toml` | String value `[project].requires-python` as a PEP 440 specifier set | Other metadata tables, `setup.py`, and `setup.cfg` are not used for runtime requirements. Unsupported or invalid specifiers are reported as not evaluated. |
| `requirements.txt` | Presence only, to recognize a Python project | Dependency contents and Python version requirements are not parsed. |

RepoReady runs fixed `--version` probes with a two-second timeout and a reduced environment. It checks each successful command independently: Windows tries `py -3`, `python`, and `python3`; macOS/Linux try `python3` and `python`. It does not infer which interpreter a project will invoke.

## Environment template

RepoReady reads `.env.example` only. It recognizes simple `NAME=value` lines and an optional `export ` prefix. Blank lines and lines beginning with `#` are ignored. It compares names with the current process environment and emits an informational finding for each missing name.

It does not read `.env`, parse shell expansion or multiline values, or decide whether a variable is required. Values from `.env.example` are not included in findings.

## Docker Compose

The scanner recognizes `compose.yaml`, `compose.yml`, `docker-compose.yaml`, and `docker-compose.yml` at the selected root. It parses YAML and checks that the top-level `services` value is a non-empty mapping. It does not validate each service definition, resolve interpolation, merge override files, contact Docker, validate against a particular engine version, or start containers.

## Other files and directories

Nested workspaces, other language manifests, alternate env-template names, Compose files passed only through command-line flags, and unsupported filenames are not scanned. A clean scan means no issue was found in the supported files; it does not mean the whole repository is valid or safe to execute.
