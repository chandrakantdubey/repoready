# Evaluate supported Node.js engine ranges accurately

<!-- repo-issue-key: node-engine-ranges -->

## Why

The current scanner compares exact runtime pins, but common `engines.node` declarations use semantic-version ranges.

## Acceptance criteria

- Evaluate documented semver operators using a maintained parser or an explicitly bounded implementation.
- Handle prerelease and disjunction cases safely, or identify them as unsupported.
- Avoid comparing ambiguous ranges as exact versions.
- Add source evidence pointing to the declaration and show the active Node.js version.
- Document the supported range grammar.
