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

## GitHub Release package

The current runnable distribution is the npm tarball attached to unprefixed tag `0.5.0`. This unprefixed tag is intentionally separate from the `v*` tag pattern that triggers npm registry publishing.

1. From the reviewed commit, run `npm ci`, `npm run typecheck`, and `npm test`.
2. Build the tarball with `npm pack` and create a SHA-256 sidecar with `sha256sum repoready-env-check-0.5.0.tgz > repoready-env-check-0.5.0.tgz.sha256`.
3. Attach both files to a GitHub Release using the unprefixed version tag and target the reviewed commit.
4. Download the release asset, verify the checksum with `sha256sum -c`, install the tarball URL in a clean npm prefix, then verify `repoready --version`, a scan, and MCP tool discovery.

The release contains a runnable package and setup documentation. Do not describe it as an npm registry publication.

## npm publishing

1. Confirm `repoready-env-check` is available in the npm registry and ensure `package.json` has the exact GitHub repository URL.
2. On npm, add a GitHub Actions trusted publisher for `chandrakantdubey/repoready`, workflow `publish.yml`, and environment `npm`.
3. Create the GitHub `npm` environment and protect release tags so only reviewed releases can publish.
4. After the corresponding GitHub Release is reviewed, create and push its `v*` npm tag. The release workflow builds the package and publishes through OIDC; no long-lived npm token is stored in GitHub. Do not push a `v*` tag until npm trusted publishing is configured.
5. Verify the package page, provenance, install command, and a clean CLI invocation before announcing the release.

npm currently requires a recent npm CLI and Node.js runtime for trusted publishing; the workflow installs a compatible npm version. Recheck npm’s trusted-publishing documentation when configuring a later registry release. The GitHub tarball is sufficient for the Build with Codex runnable-release requirement.

## GitHub Pages

The `pages.yml` workflow packages the static `site/` directory in a build job and deploys it in a dependent job after the artifact upload completes. Select **GitHub Actions** as the Pages source in repository settings if the workflow does not enable it automatically. The demo uses static sample data only; user scans are never sent to the site.

## Release recovery

- Do not overwrite a published npm version.
- If a published package has a defect, document the affected version and publish a patch release after the fix is reviewed.
- Keep previous GitHub release tags available for comparison and preserve the release workflow logs.
- If a credential or secret is exposed, revoke it first, then follow GitHub/npm incident guidance and the private reporting process.
