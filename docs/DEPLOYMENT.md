# Deployment and release operations

## Public repository setup

The public project is at `chandrakantdubey/repoready`. The `main` branch is connected to the remote, Pages uses GitHub Actions, and the issue tracker is enabled. The repository bootstrap script adds project labels and milestone groups; the issue script publishes the maintained backlog from `docs/backlog/`.

```sh
npm run gh:bootstrap
npm run gh:issues
```

Both scripts use the GitHub CLI’s active login. The issue script uses stable markers to avoid creating duplicates when rerun.

## Continuous integration

`.github/workflows/ci.yml` compiles and type-checks on Linux, macOS, and Windows across the selected Node.js support matrix. It has `contents: read` permissions and does not run repository package scripts.

## npm publishing

1. Confirm `repoready-env-check` is available and ensure `package.json` has the exact GitHub repository URL.
2. On npm, add a GitHub Actions trusted publisher for `chandrakantdubey/repoready`, workflow `publish.yml`, and environment `npm`.
3. Create the GitHub `npm` environment and protect release tags so only reviewed releases can publish.
4. Create and push a version tag such as `v0.1.0`. The release workflow builds the package and publishes through OIDC; no long-lived npm token is stored in GitHub.
5. Verify the package page, provenance, install command, and a clean CLI invocation before announcing the release.

npm currently requires a recent npm CLI and Node.js runtime for trusted publishing; the workflow installs a compatible npm version. Recheck npm’s trusted-publishing documentation when configuring the first release.

## GitHub Pages

The `pages.yml` workflow deploys the static `site/` directory. Select **GitHub Actions** as the Pages source in repository settings if the workflow does not enable it automatically. The demo uses static sample data only; user scans are never sent to the site.

## Release recovery

- Do not overwrite a published npm version.
- If a published package has a defect, document the affected version and publish a patch release after the fix is reviewed.
- Keep previous GitHub release tags available for comparison and preserve the release workflow logs.
- If a credential or secret is exposed, revoke it first, then follow GitHub/npm incident guidance and the private reporting process.
