# RepoReady configuration, versions 1 and 2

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

## Version 2: exact finding suppressions

Version 2 keeps the same environment policy and adds optional `[[suppressions]]` entries. Each entry must name one known warning or informational finding, one exact root-level file, and a non-empty reason of at most 500 characters:

```toml
version = 2

[environment]
required = ["DATABASE_URL"]
optional = ["APP_PORT"]
ignore = []

[[suppressions]]
code = "NODE_VERSION_MISMATCH"
file = ".nvmrc"
reason = "The local runtime is intentionally provided by the project's container image."
```

Copy [`examples/repoready-v2.toml`](../examples/repoready-v2.toml) and replace the rule with a real code and file from your scan. Rules match both fields exactly; globs, paths containing directories, unknown codes, duplicate rules, and findings without a source file are not supported. Errors, including invalid configuration and missing required environment names, cannot be suppressed. A matching rule removes the original warning/info from the result and adds `FINDING_SUPPRESSION_APPLIED` with the matched code and file. RepoReady does not copy the configured reason into output.

## Migration policy

Version 1 files continue to work without edits in RepoReady 0.3.0 and later. To add suppressions, upgrade RepoReady first, change `version = 1` to `version = 2`, keep the existing `[environment]` lists, and add one or more `[[suppressions]]` tables. RepoReady never rewrites the file. RepoReady 0.2.0 treats version 2 as an unsupported config and applies no policy, so upgrade the CLI before changing the config version.

## Validation and safe fallback

The top-level `version` must be the integer `1` or `2`. In either version, `environment` may contain only `required`, `optional`, and `ignore`, each a list of unique shell-style environment names. A name cannot appear in multiple lists. Version 2 additionally accepts the suppression tables described above. Unknown keys, malformed TOML, invalid names, and conflicting policies produce `REPOREADY_CONFIG_INVALID` as an error. RepoReady continues scanning but applies no policy or suppressions from an invalid file; `.env.example` names retain their conditional, informational behavior.

The file is root-level and must be a regular file; a symlink is ignored. Config values and parser snippets are not copied into error reports.
