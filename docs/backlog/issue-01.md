# Define supported configuration contract and public finding schema

<!-- repo-issue-key: define-scan-contract -->

## Why

Users need to know exactly which project files RepoReady understands and what each finding means before relying on it in CI.

## Acceptance criteria

- Document supported and unsupported Node.js, Python, environment-template, and Compose syntax.
- Define JSON schema version 1 and stability expectations.
- Define default and strict exit-code behavior.
- Give each finding a stable code, evidence source, severity, and next step.
- Mark any syntax RepoReady cannot evaluate as advisory rather than reporting a guessed mismatch.
