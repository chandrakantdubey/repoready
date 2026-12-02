# Publish a GitHub Actions onboarding example

<!-- repo-issue-key: github-actions-guide -->

## Why

The CI integration should be easy to add and should show findings where maintainers already review builds.

## Acceptance criteria

- Provide a copyable workflow using `pull_request` and least-privilege permissions.
- Write a readable `GITHUB_STEP_SUMMARY` and safe file annotations.
- Document default versus strict mode and how to handle optional findings.
- Require no `GITHUB_TOKEN`, repository secrets, or PR-comment permissions.
- Never execute package scripts from the scanned repository.
