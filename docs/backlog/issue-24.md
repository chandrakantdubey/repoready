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
