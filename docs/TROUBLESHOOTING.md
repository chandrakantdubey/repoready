# Troubleshooting

RepoReady inspects a documented set of root-level files and compares them with the environment running the scan. A clean scan means no issue was found by those checks; it is not a full validation of the repository.

## “No supported project configuration found”

Run RepoReady from the project root, or pass the root explicitly:

```sh
repoready scan --root /path/to/project
```

RepoReady does not recurse into subdirectories. Check the [supported file list](SUPPORTED_CONFIGS.md) to see what it recognizes.

## Node.js or Python version mismatch

The current runtime is the Node.js process running RepoReady. Python findings name each fixed version command that was detected. Compare those results with the project's declaration and use the interpreter command the project expects.

RepoReady reports numeric `.tool-versions` requests and the supported `.nvmrc`, `.node-version`, and `.python-version` pins. The first version request for a tool is compared; later requests on the same line are fallbacks. Moving aliases such as `latest` are reported as informational because RepoReady does not resolve them or run asdf/mise.

If a version manager is installed but RepoReady sees another version, check that the manager is active in the shell or CI step where RepoReady runs. RepoReady probes fixed `--version` commands; it does not infer which executable a project will launch.

## Python interpreter not found

RepoReady tries `python3` and `python` on Linux/macOS, and `py -3`, `python`, and `python3` on Windows. It applies a two-second timeout and a reduced environment. Activate or install the interpreter in the same environment that runs RepoReady, then scan again.

## Environment-variable finding

RepoReady compares variable names only. It never opens `.env` or includes values in reports. A conditional name from `.env.example` is informational; add it to `.repoready.toml` as required or optional if the project has a clear policy. A required name is checked against the process environment and fails the default scan when absent.

## Docker Compose finding

Compose checks are static and limited to the documented structure and relative local references. The scanner does not resolve interpolation, merge override files, validate every Compose field, run Docker, or create missing paths. Use Docker Compose's own validation in the intended environment when you need engine-level behavior.

## Warnings and exit codes

The default CLI exits nonzero for errors. Add `--strict` to also fail on warnings. Informational findings never fail a scan. Use `--format json` for a structured report or `--format github` for Actions annotations and a job summary.

## Metadata file skipped

Supported content files larger than 1 MiB are skipped and reported as `SCAN_METADATA_TOO_LARGE`. Reduce or split the metadata file and rerun the scan. Files checked only for presence are not read.
