# RepoReady demo workspace

This synthetic project intentionally contains setup mismatches for the CLI walkthrough. Its `.tool-versions` pins Node 24 and Python 3.12 while the GitHub Actions matrix selects Node 22 and Python 3.11. It has no install scripts, credentials, or real secret values. `local.env` and `runtime-data/` are intentionally absent so RepoReady can demonstrate missing-reference findings without opening or changing anything.

The duplicate lockfiles, local-to-CI runtime drift, missing env file, and missing bind source are deliberate. Do not run Docker Compose or install packages in this sample workspace.
