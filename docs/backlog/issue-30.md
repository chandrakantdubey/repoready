# Read Node and Python pins from .tool-versions

<!-- repo-issue-key: tool-versions-pins -->

## Why

Projects using asdf or mise can declare several runtimes in one shared `.tool-versions` file. RepoReady currently checks `.nvmrc` and `.python-version` but misses those declarations, leaving a common local/CI mismatch undiagnosed.

## Acceptance criteria

- Read the root `.tool-versions` file with the existing metadata size limit and never invoke asdf, mise, or project commands.
- Compare the first version request for `node`, `nodejs`, and `python`; report aliases and selectors as informational instead of guessing.
- Attach source lines to findings and detect conflicts with existing version pins and Python `requires-python` metadata.
- Document the supported subset and its limitations; ignore unrelated tool entries.
- Add synthetic regression coverage and verify typecheck plus the cross-platform CI matrix before release.

## Status

Implementation, documentation, typecheck, and the Python-enabled 44-case local suite are complete. Cross-platform CI and the 0.5.0 public release remain pending.
