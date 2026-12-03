# Finding code registry

Finding codes are stable identifiers for automation. Existing codes keep their meaning and default severity. New codes may be added; consumers should handle unknown codes and must not assume this registry is a closed enum.

| Code | Default severity | Evidence source | Meaning and recommended response |
|---|---|---|---|
| `REPOREADY_CONFIG_INVALID` | error | `.repoready.toml` | Configuration syntax or policy is invalid; correct it using the version 1 or 2 configuration guide. |
| `FINDING_SUPPRESSION_APPLIED` | info | `.repoready.toml` | One or more warning/info findings were omitted by exact code-and-file rules; review those rules periodically. |
| `NODE_PACKAGE_JSON_INVALID` | error | `package.json` | JSON parsing failed; correct the syntax. |
| `NODE_MULTIPLE_LOCKFILES` | warning | Known root-level lockfiles | Multiple package-manager lockfiles are present; keep the intended manager’s lockfile. |
| `NODE_PACKAGE_MANAGER_MISMATCH` | warning | `package.json`, detected lockfile | Declared manager differs from the first recognized lockfile; align the declaration and lockfile. |
| `NODE_PIN_NOT_EXACT` | info | `.nvmrc`, `.node-version`, or `.tool-versions` | Pin is missing or uses an alias/range RepoReady cannot compare; use a fixed version if exact checking is desired. |
| `NODE_ENGINE_RANGE_INVALID` | error | `package.json` | `engines.node` is not a valid npm semver range; correct it. |
| `NODE_ENGINE_RANGE_MISMATCH` | warning | `package.json`, current Node.js runtime | Current Node.js is outside `engines.node`; activate a supported runtime. |
| `NODE_PINS_CONFLICT` | warning | `.nvmrc`, `.node-version`, or `.tool-versions` | Version requirements are incompatible at the precision both pins specify; align the declarations. |
| `NODE_VERSION_MISMATCH` | warning | Node version pin, current Node.js runtime | Current Node.js does not match an exact pin; switch to the declared version. |
| `PYTHON_PIN_NOT_EXACT` | info | `.python-version` or `.tool-versions` | Pin is missing or not a numeric version RepoReady compares; use a fixed version for exact checking. |
| `PYTHON_PYPROJECT_INVALID` | error | `pyproject.toml` | TOML parsing failed; correct the syntax. |
| `PYTHON_REQUIREMENT_NOT_EVALUATED` | info | `pyproject.toml` | `requires-python` syntax is unsupported or invalid; review it with Python packaging tools. |
| `PYTHON_METADATA_CONFLICT` | warning | `.python-version`, `.tool-versions`, `pyproject.toml` | Version requirements conflict at their shared precision or with `requires-python`; align them. |
| `PYTHON_NOT_FOUND` | warning | Python metadata and fixed interpreter probes | No supported Python command was found; install or activate an appropriate interpreter. |
| `PYTHON_INTERPRETERS_DETECTED` | info | Fixed Python interpreter probes | One or more interpreter commands returned versions; choose the command used by the project. |
| `PYTHON_INTERPRETERS_DIFFER` | info | Fixed Python interpreter probes | Available Python commands select different versions; choose the project’s interpreter explicitly. |
| `PYTHON_VERSION_MISMATCH` | warning | `.python-version` or `.tool-versions`, interpreter probe | A Python command differs from the exact pin; use a matching command. |
| `PYTHON_REQUIREMENT_MISMATCH` | warning | `pyproject.toml`, interpreter probe | A Python command is outside `requires-python`; use a supported interpreter. |
| `ENVIRONMENT_VARIABLE_NAME_MISSING` | info | `.env.example` or `.repoready.toml`, process variable names | An optional or conditional name is absent from the current process environment; set it only if needed for the task. |
| `ENVIRONMENT_VARIABLE_REQUIRED` | error | `.repoready.toml`, process variable names | A name marked required is absent; provide it through the appropriate local or CI environment. |
| `COMPOSE_SERVICES_MISSING` | warning | Recognized Compose YAML file | YAML has no top-level `services` mapping; add one or remove the misidentified file. |
| `COMPOSE_SERVICES_EMPTY` | warning | Recognized Compose YAML file | `services` is empty; add a service or remove the unused file. |
| `COMPOSE_SERVICE_INVALID` | error | Recognized Compose YAML file | A service entry or selected supported field has an invalid shape; review the service mapping without relying on parser snippets. |
| `COMPOSE_CONFIG_PARSED` | info | Recognized Compose YAML file | YAML contains a non-empty service mapping; this is a partial static check, so use Docker Compose validation for full engine/interpolation checks. |
| `COMPOSE_ENV_FILE_MISSING` | error | Recognized Compose YAML file | A required relative `env_file` reference does not point to an existing regular file inside the workspace; create it or correct the reference. File contents are never read. |
| `COMPOSE_BIND_PATH_MISSING` | warning | Recognized Compose YAML file | A relative bind source does not currently exist inside the workspace; create it or correct the reference. Compose may create some short-syntax bind sources automatically. |
| `COMPOSE_YAML_INVALID` | error | Recognized Compose YAML file | YAML parsing failed; correct the syntax. Parser snippets are omitted from reports. |
| `CI_WORKFLOW_INVALID` | warning | `.github/workflows/*.yml` or `.yaml` | Workflow YAML could not be safely parsed, so CI runtime versions were not inferred; correct the YAML and rerun RepoReady. |
| `CI_WORKFLOW_COUNT_LIMIT` | warning | `.github/workflows` | More than 25 workflow files were found; RepoReady skipped workflow parity analysis rather than silently scanning a partial set. |
| `CI_RUNTIME_VERSION_MISMATCH` | warning | GitHub Actions setup-node/setup-python input and project runtime metadata | A statically resolved CI runtime conflicts with the project's exact pin or supported range; align the workflow or project policy. |
| `CI_RUNTIME_VERSION_NOT_EVALUATED` | info | GitHub Actions workflow and project runtime metadata | A dynamic expression, unsupported version file/syntax, or insufficient version precision prevents a safe comparison; review the line manually. Raw expressions and configuration values are not copied into reports. |
| `CI_RUNTIME_PROJECT_PIN_MISSING` | info | GitHub Actions setup-node/setup-python input | CI configures a runtime without a supported root-level project pin or range; add a shared project pin/range if local-to-CI parity is expected. |
| `SCAN_METADATA_TOO_LARGE` | warning | A supported root-level metadata file | File exceeds the 1 MiB read limit and is skipped; reduce or split it, then rerun the scan. The warning includes no file contents. |
| `NO_SUPPORTED_PROJECT_FOUND` | info | Selected scan root | No recognized root-level configuration was found; select the project root or add a supported manifest. |
