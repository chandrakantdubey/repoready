# Expand Python interpreter and requirement handling

<!-- repo-issue-key: python-version-support -->

## Why

Python projects express versions in several files and use PEP 440 requirement syntax, which is broader than simple exact pins.

## Acceptance criteria

- Inventory supported pins and `requires-python` sources.
- Evaluate the agreed PEP 440 subset with a standards-compatible parser.
- Report interpreter discovery source and avoid conflating multiple installed interpreters.
- Report unsupported markers or specifiers without guessing.
- Document OS-specific probe behavior and fallback choices.
