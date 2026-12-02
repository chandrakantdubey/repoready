# Configure npm trusted publishing and tagged releases

<!-- repo-issue-key: npm-release -->

## Why

Users need a verifiable, repeatable package release that does not depend on a long-lived publish token.

## Acceptance criteria

- Confirm the npm package name is still available and set repository metadata correctly.
- Configure the npm trusted publisher for the exact GitHub repository and workflow.
- Publish only from reviewed version tags after the release checks succeed.
- Limit `id-token: write` to the publish job and use provenance where eligible.
- Document release, rollback, and post-release verification steps.
