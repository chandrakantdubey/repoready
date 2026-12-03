# Supported project configuration

RepoReady reads a short allowlist of files from the selected project root and, for CI parity, regular workflow files directly inside `.github/workflows`. It does not recurse elsewhere. Known configuration files or path components that are symlinks are ignored. Unsupported files are left untouched and are not treated as errors.

Every supported metadata file whose contents RepoReady reads is capped at 1,048,576 bytes. A larger file is skipped and produces `SCAN_METADATA_TOO_LARGE`; the scanner reads at most one byte beyond the cap to detect a file that grows after its initial size check. Files checked only for presence are inspected with filesystem metadata and are not read.

The optional [`.repoready.toml` version 1 or 2 policy](CONFIGURATION.md) can mark environment names required, optional, or ignored. Version 2 also supports exact code-and-file suppressions for warning and informational findings.

The root `.tool-versions` file is read once and inspected only for `node`, `nodejs`, and `python` entries. For each tool name, RepoReady uses its first matching line and compares the first version request on that line; additional versions on that line are fallback requests and are not compared. `node` and `nodejs` are handled as separate declarations and can produce a conflict if their requirements disagree. Numeric major, major/minor, and major/minor/patch requests can be compared. Missing versions, aliases such as `latest`, selectors, and backend-specific requests are reported as informational and not evaluated. Comments are supported. Other tool entries are ignored. RepoReady does not run asdf, mise, or any other version manager.

## Node.js

| File | What RepoReady reads | Current limits |
|---|---|---|
| `.repoready.toml` | Version 1/2 environment lists; version 2 exact finding suppressions | Unknown keys are rejected. Suppressions require a known warning/info code, one root-level file, and a reason. See [configuration policy](CONFIGURATION.md). |
| `package.json` | JSON `engines.node` semver range and `packageManager` name | JSONC is not accepted. Only the manager name is compared; lockfile contents are not parsed. A manager without a recognized lockfile mapping may be reported as a mismatch. |
| `.nvmrc`, `.node-version` | First line as a numeric version, optionally prefixed with `v` | Major, major/minor, and major/minor/patch pins are compared. Moving aliases such as `node` and `lts/*` are reported as not evaluated. |
| `.tool-versions` | First `node` and first `nodejs` entry, if present | Only the first version request for each tool name is compared; see the supported subset above. |
| `package-lock.json`, `npm-shrinkwrap.json`, `pnpm-lock.yaml`, `yarn.lock`, `bun.lock`, `bun.lockb` | Presence of known root-level lockfiles | Contents and lockfile versions are not validated. Multiple files and a declared-manager mismatch are reported. |

The runtime being checked is the Node.js process running RepoReady.

## Python

| File | What RepoReady reads | Current limits |
|---|---|---|
| `.python-version` | First line as a numeric version, optionally prefixed with `v` | Major, major/minor, and major/minor/patch pins are compared. Aliases and ranges are reported as not evaluated. |
| `.tool-versions` | First `python` entry | Only the first version request is compared; see the supported subset above. |
| `pyproject.toml` | String value `[project].requires-python` as a PEP 440 specifier set | Other metadata tables, `setup.py`, and `setup.cfg` are not used for runtime requirements. Unsupported or invalid specifiers are reported as not evaluated. |
| `requirements.txt` | Presence only, to recognize a Python project | Dependency contents and Python version requirements are not parsed. |

RepoReady runs fixed `--version` probes with a two-second timeout and a reduced environment. It checks each successful command independently: Windows tries `py -3`, `python`, and `python3`; macOS/Linux try `python3` and `python`. It does not infer which interpreter a project will invoke.

## GitHub Actions runtime parity

RepoReady inspects at most 25 regular `.yml`/`.yaml` files directly under `.github/workflows`. Each workflow uses the shared 1 MiB metadata limit. The scanner parses YAML as data and never executes a workflow, contacts GitHub, evaluates expressions, or reads secrets.

For `actions/setup-node` and `actions/setup-python`, RepoReady parses YAML inputs as data and compares supported version requests with root-level project declarations. It resolves a simple `${{ matrix.axis }}` reference only when that axis is a scalar list in the same job's `strategy.matrix`. Node numeric/partial versions and semver ranges are supported; Python numeric versions, `x` ranges, and simple comparator ranges are supported. Common Python comparator ranges are checked against exact pins, while unsupported or imprecise comparisons are reported for manual review. Direct numeric Python requests are compared with `project.requires-python` when the requested precision is sufficient. The Node `engines.node` semver range is evaluated against numeric and semver CI requests.

`node-version-file` is shared when it references `.nvmrc`, `.node-version`, `.tool-versions`, or a `package.json` with a supported `engines.node` range. `python-version-file` is shared when it references `.python-version`, `.tool-versions`, or `pyproject.toml` with a supported `project.requires-python` range. Moving aliases such as `lts/*`, `latest`, `current`, and `*`, other files, expressions, include/exclude matrix transforms, and unsupported version syntax are reported as not evaluated rather than guessed. Workflows without a supported project pin are reported as missing a local comparison point. See the upstream [`setup-node` version syntax](https://github.com/actions/setup-node#supported-version-syntax) and [`setup-python` version syntax](https://github.com/actions/setup-python/blob/main/docs/advanced-usage.md#using-the-python-version-input) for inputs that can change over time.

## Environment template

RepoReady reads `.env.example` only. It recognizes simple `NAME=value` lines and an optional `export ` prefix. Blank lines and lines beginning with `#` are ignored. It compares names with the current process environment and emits an informational finding for each missing name.

It does not read `.env`, parse shell expansion or multiline values, or decide whether a variable is required. Values from `.env.example` are not included in findings.

## Docker Compose

The scanner recognizes `compose.yaml`, `compose.yml`, `docker-compose.yaml`, and `docker-compose.yml` at the selected root. It parses YAML, checks that `services` is a non-empty mapping, and checks that each service is a mapping. For selected service fields it validates the basic shapes of `image`, `build`, `command`, `entrypoint`, `env_file`, and `volumes`; it does not validate every Compose field or enforce a specific Compose version.

Required relative `env_file` references and relative bind sources written with `./` or `../` are checked for existence relative to the Compose file. For long volume syntax, this applies when `type` is `bind`. `env_file` entries with `required: false` are allowed to be absent. The scanner uses `lstat` on path components only; it never opens referenced files, follows symlinks, or checks paths outside the selected workspace. Absolute paths and paths containing unresolved variable interpolation are skipped. A missing short-syntax bind source is a warning because Compose may create a directory for some mounts.

These are static checks, not full Compose validation. RepoReady does not resolve interpolation, merge override files, process `include` or `extends`, validate the complete Compose specification, contact Docker, or start/build/pull containers. Run Docker Compose's own config validation when engine and interpolation checks are needed. See Docker's [services reference](https://docs.docker.com/reference/compose-file/services/), [`env_file` reference](https://docs.docker.com/reference/compose-file/services/#env_file), and [volumes reference](https://docs.docker.com/reference/compose-file/services/#volumes).

## Other files and directories

Nested workspaces, other language manifests, alternate env-template names, Compose files passed only through command-line flags, and unsupported filenames are not scanned. A clean scan means no issue was found in the supported files; it does not mean the whole repository is valid or safe to execute.
