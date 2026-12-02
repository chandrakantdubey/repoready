# RepoReady configuration, version 1

Create `.repoready.toml` at the root you scan to make environment-variable expectations explicit. The scanner reads this file as TOML. It does not execute it or read variable values.

Copy [`examples/repoready.toml`](../examples/repoready.toml) and replace the example names with the names used by your project.

```toml
version = 1

[environment]
required = ["DATABASE_URL"]
optional = ["PORT", "DEBUG"]
ignore = ["LEGACY_FLAG"]
```

## Environment policy

- `required`: a missing variable produces an `ENVIRONMENT_VARIABLE_REQUIRED` error. Errors fail the default scan and `--strict` mode.
- `optional`: a missing variable produces an informational finding. It never fails a scan.
- `ignore`: missing names are omitted from findings, even when listed in `.env.example`.
- Names in `.env.example` that are not listed in one of these sets are treated as conditional and reported as informational findings when absent.

Names in `required` and `optional` are checked even when they are not present in `.env.example`. RepoReady checks names only with the current process environment’s key list. Name matching, including policy classification, is case-insensitive on Windows and case-sensitive on macOS/Linux. It never reads `.env` or prints values.

## Validation and safe fallback

The top-level `version = 1` is required. `environment` may contain only `required`, `optional`, and `ignore`, each a list of unique shell-style environment names. A name cannot appear in multiple lists. Unknown keys, malformed TOML, invalid names, and conflicting policies produce `REPOREADY_CONFIG_INVALID` as an error. RepoReady continues scanning but applies no policy from an invalid file; `.env.example` names retain their conditional, informational behavior.

The file is root-level and must be a regular file; a symlink is ignored. Suppression of non-environment findings is not part of configuration version 1 yet.
