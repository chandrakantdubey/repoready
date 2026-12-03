# RepoReady demo workspace

This synthetic project intentionally contains setup mismatches for the CLI walkthrough. It has no install scripts, credentials, or real secret values. `local.env` and `runtime-data/` are intentionally absent so RepoReady can demonstrate missing-reference findings without opening or changing anything.

The duplicate lockfiles, `.tool-versions` Node version difference, missing env file, and missing bind source are deliberate. Do not run Docker Compose or install packages in this sample workspace.
