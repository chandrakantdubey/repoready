# Bound metadata reads and report oversized files

<!-- repo-issue-key: bounded-metadata -->

## Why

Scans parse repository-controlled metadata. A very large supported file can consume avoidable memory and stall useful diagnosis. Keep metadata inspection bounded and make skipped files visible without exposing their contents.

## Acceptance criteria

- Enforce one documented byte limit for each supported metadata file read, including protection against file growth after the initial stat.
- Return a clear, stable warning for every supported file skipped because it exceeds the limit; include only its known filename and size-limit fact, never contents.
- Preserve existing behavior for missing, unreadable, and symlinked files.
- Cover representative metadata readers, redaction, and the exact limit with regression tests.
- Document the limit and its impact in supported-config and finding references.
- Pass typecheck and the existing full test suite; verify the change in the cross-platform CI matrix.

## Delivered

- Added a 1,048,576-byte cap to supported metadata content reads. The file handle checks its opened size and reads no more than one byte beyond the cap if the file grows after that check.
- Added `SCAN_METADATA_TOO_LARGE`, a warning that names the known config file and limit but contains no file values.
- Added exact-limit and oversized-file coverage across all supported content readers, including redaction from JSON, terminal, and Markdown reports.
- Documented the cap in the README, supported-config matrix, threat model, and finding registry.

Verification: local typecheck and all 42 tests passed (40 pass, two expected platform/CI-only skips). The nine-job Linux/macOS/Windows × Node 22/24/26 matrix passed for [commit `ec54bc3`](https://github.com/chandrakantdubey/repoready/commit/ec54bc3) ([CI run](https://github.com/chandrakantdubey/repoready/actions/runs/47046593057)).
