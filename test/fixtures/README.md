# Acceptance fixtures

These small repository snapshots are synthetic inputs for RepoReady's automated acceptance tests. They contain no project scripts, credentials, or real secret values. Tests read them directly and assert finding codes, severity, source paths, recommendations, redaction, and CLI exit behavior.

`manifest.json` defines the expected results for the deterministic fixtures. Python runtime fixtures run in CI after Python 3.12 is installed; the missing-runtime case temporarily supplies an empty `PATH`.

The `node-tool-versions`, `node-tool-versions-alias`, and `python-tool-versions` fixtures cover first-request behavior, fallback versions, aliases, missing versions, comments, unrelated tools, source lines, and runtime mismatches.
