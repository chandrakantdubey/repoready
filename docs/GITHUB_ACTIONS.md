# GitHub Actions integration

RepoReady can annotate a workflow run and add a Markdown summary without repository write access, secrets, or a PR-comment bot.

## Add the workflow

Copy [`examples/github-actions/repoready.yml`](../examples/github-actions/repoready.yml) to `.github/workflows/repoready.yml` in the project you want to scan. The example installs the versioned tarball attached to the [GitHub release](https://github.com/chandrakantdubey/repoready/releases). Replace `0.3.0` in the example with the reviewed version you want to pin.

The workflow runs on `pull_request` and pushes to `main`, requests only `contents: read`, and passes no token or secrets to RepoReady. It uses GitHub’s checkout and Node setup actions, then runs the RepoReady CLI against the checked-out workspace.

## Findings and exit behavior

`--format github` writes a step summary to `GITHUB_STEP_SUMMARY` and emits warning/error annotations with file locations when available. Information findings appear in the summary.

By default, only errors fail the command; warnings remain visible. Add `--strict` to fail on warnings as well as errors. Remove `--strict` if advisory setup differences should not block merges.

The scan does not run package scripts from the project, install its dependencies, start containers, access the network, or modify its files. The workflow does not use `pull_request_target` or grant write permissions.
