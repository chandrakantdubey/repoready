# Establish cross-platform diagnostic acceptance corpus

<!-- repo-issue-key: cross-platform-corpus -->

## Why

PATH behavior, interpreter launchers, file paths, and line endings differ across Linux, macOS, and Windows.

## Acceptance criteria

- Exercise supported checks on Linux, macOS, and Windows.
- Verify Python discovery and paths on each platform.
- Document platform-specific limitations instead of silently changing results.
- Keep findings stable in meaning even if evidence formatting differs.
- Add an issue checklist for each new platform-sensitive probe.
