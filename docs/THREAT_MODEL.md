# Threat model

## Assets

- Project configuration and the selected scan root.
- Environment-variable names and generated findings.
- Developer trust in diagnostic output and recommendations.
- GitHub workflow and release integrity.

## Trust boundaries

- The selected repository is untrusted input. Known root-level metadata may be malformed, oversized, or replaced while it is being scanned.
- RepoReady configuration is untrusted data. It is parsed, never executed, and accepts only versioned environment-name policies and exact finding suppressions.
- Local executables found on PATH are external programs. Python probes use fixed version commands, a reduced environment, a timeout, and bounded output.
- Pull request content is untrusted. CI uses a read-only token, does not persist checkout credentials, and does not pass repository secrets to the scan.
- The MCP server resolves one selected workspace at startup. Tool paths must be relative to that root and are checked both lexically and after canonical path resolution.

## Data handling

- RepoReady never opens .env files. It reads variable names from .env.example and .repoready.toml, and reads only the names of variables in the current process environment.
- Reports do not contain environment-variable values. They show variable names where needed to explain a missing requirement.
- Findings avoid echoing raw configuration strings. Invalid syntax uses fixed explanations; comparisons may show parsed numeric versions, recognized package-manager names, and source file paths.
- Parser exceptions are caught without including parser snippets. JSON, TOML, YAML, semver, and Python requirement errors do not print raw configuration lines.
- CLI output includes the scan root selected by the user. MCP results use a relative root label.

## File access and process probes

- File readers resolve fixed metadata names under the selected root and reject paths outside it.
- Before reading, the scanner checks that a known metadata path is a regular file and not a symlink. On POSIX it opens with no-follow and nonblocking flags; on all platforms it compares the opened file identity with the earlier file status before reading. This prevents a symlink swap from redirecting the read.
- Content reads are capped at 1,048,576 bytes, including a one-byte-over-limit probe if the file grows after its initial size check. Larger supported metadata files are skipped with `SCAN_METADATA_TOO_LARGE`; the finding does not include file contents.
- `.tool-versions` is read once as bounded data. Findings include only numeric runtime requests that can be compared; aliases and selectors receive fixed informational guidance, and other tool entries are ignored.
- Lockfile detection uses lstat only and never reads lockfile contents.
- Compose reference checks use lstat on relative path components only. They reject symlinks, paths outside the selected workspace, and unresolved/absolute references; referenced env files and bind-source contents are never opened.
- Python probes try only py -3, python, and python3 on Windows, or python3 and python elsewhere. They pass only PATH and the Windows command-resolution variables, time out after two seconds, and accept at most 1 KiB of command output.
- RepoReady does not run project scripts, package managers, build tools, containers, or arbitrary commands.

## Threats and controls

| Threat | Control |
|---|---|
| Environment values appear in reports | Never open .env; read only names from .env.example and .repoready.toml; regression canaries check JSON, terminal, GitHub annotation/summary, and MCP output. |
| A configuration value is copied into an error | Use static parser and syntax explanations; do not emit raw invalid pins, requirements, package-manager values, or parser snippets. |
| A repository script runs during scan | No package scripts, install hooks, Makefiles, Docker commands, or repository-provided executables are started. |
| A symlink or traversal reads outside the selected root | Resolve known paths under the root, reject symlinks, use no-follow opens where available, verify opened-file identity, and canonicalize MCP roots and subpaths. |
| A Compose path reference causes a secret file or out-of-root path to be inspected | Check only relative reference metadata with lstat, reject symlink components, keep the canonical path under the selected workspace, and never read referenced file contents. |
| A parser crashes or hangs on malformed input | Catch parser errors and suppress their text; Python probes have time and output bounds. |
| A very large metadata file exhausts memory or parser time | Limit content reads to 1,048,576 bytes, stop before passing larger input to parsers, and emit a value-free warning for each skipped supported file. |
| PATH points to an unexpected Python executable | Probe only fixed version commands with a reduced environment, a two-second timeout, and a 1 KiB output cap. The executable resolved through PATH is still external and must be trusted by the machine running RepoReady. |
| Pull request code obtains a write token or checkout credential | Workflows grant contents: read, checkout sets persist-credentials: false, and no secrets, PR comments, or pull_request_target are used. |
| A GitHub Action tag changes without review | Repository workflows pin actions to full commit SHAs; Dependabot checks GitHub Actions weekly and changes require review. |
| Pages or npm publishing receives broad permissions | Pages write and OIDC permissions are confined to the deploy job; npm OIDC permission is confined to the release-tag publish job. Registry trusted-publisher setup and environment protections remain release follow-ups. |
| MCP changes files or escapes its selected workspace | MCP exposes only read-only scan/detail tools, labels results with relative paths, and rejects absolute, traversing, or out-of-root paths. |

## Residual risks and scope

The scanner is not a malware scanner, dependency vulnerability scanner, secret scanner, sandbox, or proof that a repository is safe to execute. Compose validation covers only documented structural fields and local relative path existence; Docker Engine, interpolation, and multi-file merge validation remain outside scope. Python probes intentionally execute the installed interpreter selected through PATH. Supported content files above the 1 MiB cap are skipped; users with unusually large generated metadata must inspect it with ecosystem tooling. CLI output includes the selected scan root, and reports include environment-variable names where needed; users should review logs before sharing them publicly.
