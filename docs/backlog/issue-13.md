# Prepare the Build with Codex Evidence Pack and submission

<!-- repo-issue-key: contest-evidence -->

## Why

The competition evaluates lifecycle depth, Codex/model discipline, engineering craft, and the working result—not just the final repository.

## Acceptance criteria

- Replace stage placeholders with the eight exact workshop lifecycle labels.
- Link real artifacts, decisions, commits, release, live demo, and submission URL.
- Record model/reasoning-effort choices and actual review/verification outcomes.
- Include a concise end-to-end demo walkthrough.
- Submit only after the public repo and runnable release links have been checked.

## Progress

- The evidence index uses the exact eight lifecycle labels and links the product plan, threat model, repository, live demo, release, checksums, CI runs, and form.
- Model is logged as GPT-6 from the Codex session context; the interface does not expose a reasoning-effort label, so none is inferred.
- Added a synthetic end-to-end workspace, schema-valid sample report, and [demo walkthrough](../DEMO_WALKTHROUGH.md). The example uses only placeholder values and deliberately absent local paths.
- The 41-case update passed the [nine-job CI matrix](https://github.com/chandrakantdubey/repoready/actions/runs/47044620026); the [Pages deployment](https://github.com/chandrakantdubey/repoready/actions/runs/47044620127) passed, and the public site and JSON report returned HTTP 200 on 2026-12-03.
- The bounded metadata-read update added a 42nd test case and passed the [nine-job matrix](https://github.com/chandrakantdubey/repoready/actions/runs/47046593057).
- Published the synchronized [0.4.0 CLI release](https://github.com/chandrakantdubey/repoready/releases/tag/0.4.0), verified its checksum and clean install, and redeployed the [live site](https://chandrakantdubey.github.io/repoready/) with a direct release link.
- A read-only compatibility review of three pinned Compose files is recorded in the development plan. It confirms config patterns only; developer pain and actionable value still need validation.
- The participant identified the motivating problem as local Node.js/Python versions differing from CI; broader developer validation remains future research.
- Issue #30 added bounded, static asdf/mise `.tool-versions` parsing for Node.js and Python, with source-line evidence. `npm run typecheck` passed; the Python-enabled 44-case suite passed with 43 passes and one expected Windows-only skip; all nine cross-platform jobs passed in [CI run 47053557234](https://github.com/chandrakantdubey/repoready/actions/runs/47053557234).
- Published [RepoReady 0.5.0](https://github.com/chandrakantdubey/repoready/releases/tag/0.5.0) with a [portable SHA-256 sidecar](https://github.com/chandrakantdubey/repoready/releases/download/0.5.0/repoready-env-check-0.5.0.tgz.sha256). Downloaded assets verified; a clean-prefix install reported version 0.5.0 and the demo scan reported `.tool-versions` line 1. The [Pages deployment](https://github.com/chandrakantdubey/repoready/actions/runs/47053557204) passed and the live site returned HTTP 200.
- The evidence pack and non-personal form fields are ready. The official form has not been submitted; the participant must enter their email, name, and Codex account email before submitting.
