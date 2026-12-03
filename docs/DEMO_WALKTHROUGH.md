# RepoReady demo walkthrough

This walkthrough uses the synthetic [`examples/demo-workspace`](../examples/demo-workspace). Its mismatches are intentional; the folder contains no real credentials and no `.env` file.

## Run the current source

From a clone of the public repository:

```sh
npm ci
npm run build
node dist/cli.js scan --root examples/demo-workspace
```

The demo reports the declared Node 24 version against the active runtime, conflicting npm/pnpm lockfiles, the intentionally absent required `local.env`, and the absent relative bind source. It may also report that the synthetic variable in `.env.example` is missing from the current process environment. `--format json` shows the same findings as structured data.

RepoReady checks `local.env` and the bind source by metadata only. It does not read `local.env`, create the missing paths, install dependencies, execute the service command, or contact Docker. A strict scan exits nonzero because the demo includes an error-level missing env file.

## Review the live sample

Open the [RepoReady demo site](https://chandrakantdubey.github.io/repoready/) and its [sample JSON report](https://chandrakantdubey.github.io/repoready/demo-report.json). The displayed report was captured with Node 22.23.4 and Python discovery disabled; findings can vary with the Node version and environment variables on your machine.

## Try a clean rerun safely

Copy the example folder to a temporary directory before changing it. Select Node 24, keep only the lockfile that matches `packageManager`, create a local `local.env` containing demo-only values if the service needs it, and create `runtime-data/`. Rerun RepoReady against that copy. The scanner itself will not read the local env file or apply any of those changes.

The published [0.3.0 release](https://github.com/chandrakantdubey/repoready/releases/tag/0.3.0) is a runnable earlier version. Use the current source checkout above to see the newer Compose path diagnostics until the next release is published.
