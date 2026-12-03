# Build with Codex Evidence Pack

**Status:** RepoReady 0.6.0 is released, the site and runnable artifact are verified, and the participant has not submitted the official form. Independent developer validation remains open in [issue #32](https://github.com/chandrakantdubey/repoready/issues/32).

## Submission checklist

| Requirement | Status | Evidence |
|---|---|---|
| Public GitHub repository with source and commit history | Complete | [Repository](https://github.com/chandrakantdubey/repoready) |
| `AGENTS.md` in the repository | Complete | [`AGENTS.md`](../AGENTS.md) |
| Automated tests | The 56-case Python-enabled suite passes locally: 55 passed and one expected Windows-only case skipped. The 0.6.0 Linux/macOS/Windows × Node 22/24/26 matrix passed all nine jobs. | [Automated tests](../test/scan.test.js), [nine-job CI run](https://github.com/chandrakantdubey/repoready/actions/runs/47063825577) |
| Codex Evidence Pack documenting stages, capabilities, and models | Complete; model/effort metadata is only recorded where exposed to the session | This file |
| Live URL or runnable release with clear setup | The live site and synchronized 0.6.0 release are public. The release tarball was downloaded from GitHub, its portable SHA-256 sidecar verified, installed into a clean prefix, and run against the demo workspace. | [Docs/demo](https://chandrakantdubey.github.io/repoready/), [walkthrough](https://github.com/chandrakantdubey/repoready/blob/main/docs/DEMO_WALKTHROUGH.md), [sample JSON](https://chandrakantdubey.github.io/repoready/demo-report.json), [GitHub release 0.6.0](https://github.com/chandrakantdubey/repoready/releases/tag/0.6.0), [`README.md`](../README.md) |
| No confidential employer code, customer data, or credentials | Complete for current repository | All fixtures use synthetic data; never add real `.env` values or employer source |

## Official lifecycle stages

The official form names the stages **Understand, Plan, Build, Test, Review, Document, Ship, Automate**. Keep each row linked to a real artifact and update its status as the work progresses.

| Stage | RepoReady artifact/evidence | Status |
|---|---|---|
| Understand | User-stated frustration: local Node.js/Python versions differ from CI; read-only compatibility review of [asdf](https://asdf-vm.com/guide/introduction.html), [mise](https://mise.jdx.dev/dev-tools/versions.html), and three pinned Compose files from [n8n](https://github.com/n8n-io/n8n/blob/4233092c8cbe0d1fe60f5dee25627a28c1f1fbc5/docker/get-n8n-compose.yml), [Immich](https://github.com/immich-app/immich/blob/1bcde409f6148efbc3af0134f201050fcc1ff9cb/docker/docker-compose.yml), and [Outline](https://github.com/outline/outline/blob/731d681c26ff249a1916d540d6e5fe38b52dcbcc/docker-compose.yml) | The personal problem and initial format compatibility are recorded. Broader frequency and effectiveness still need developer validation. |
| Plan | Milestone-driven product/deployment plan, threat model, and public issue backlog | Complete for the current scope |
| Build | TypeScript CLI, Node semver checks, Python PEP 440 checks, asdf/mise `.tool-versions` pins, GitHub Actions parity, environment policy, Compose diagnostics, reporters, read-only Codex MCP, and synthetic corpus | The live demo and sample JSON show local runtime mismatches and Node 22/Python 3.11 CI drift against Node 24/Python 3.12 pins, with workflow line evidence; 0.6.0 source is public. |
| Test | 56 Node test-runner cases over 23 checked-in synthetic repositories, including setup-node semver ranges, setup-python numeric/x/comparator requests, matrices, shared files, YAML numeric precision, redaction, MCP boundaries, schema, and docs/code drift | `npm run typecheck` passed; `REPOREADY_CI_PYTHON=1 npm test` passed with 55 pass and one expected Windows-only skip. [All nine cross-platform CI jobs passed](https://github.com/chandrakantdubey/repoready/actions/runs/47063825577). |
| Review | Source/safety review, official competition requirement review, release smoke test, and CI review | Downloaded 0.6.0 release checksum verified; clean-prefix install reported version 0.6.0 and two line-aware CI mismatches at `.github/workflows/ci.yml` lines 18 and 21. The deployed page and sample report returned HTTP 200 and showed two CI findings. |
| Document | README, `AGENTS.md`, architecture, supported configuration matrix, validation plan, threat model, roadmap, deployment guide, troubleshooting, demo walkthrough, sample workspace, and this evidence index | 0.6.0 support boundaries, runnable demo, user-stated problem, validation targets, and submission links are published. Independent developer validation remains explicitly unclaimed. |
| Ship | Public repository, deployed Pages site, and versioned CLI release with setup instructions and checksum | [Release 0.6.0](https://github.com/chandrakantdubey/repoready/releases/tag/0.6.0) and its [SHA-256 sidecar](https://github.com/chandrakantdubey/repoready/releases/download/0.6.0/repoready-env-check-0.6.0.tgz.sha256) are public; the [live site](https://chandrakantdubey.github.io/repoready/) is deployed. npm publication is optional and remains a follow-up. |
| Automate | GitHub Actions build/typecheck/test, onboarding workflow, Pages, Dependabot, issue bootstrap/sync | The [0.6.0 nine-job matrix](https://github.com/chandrakantdubey/repoready/actions/runs/47063825577) and [Pages deployment](https://github.com/chandrakantdubey/repoready/actions/runs/47063825573) succeeded. |

## Codex capabilities used

For each meaningful session, record the capabilities used and link the output. Examples for the current work include:

- Web research of the official challenge brief and submission form.
- Multi-file code and documentation edits in the shared repository.
- Terminal commands for dependency installation, typechecking, building, and running the test suite.
- Git and GitHub CLI for repository history, issues, workflows, and deployment setup.
- GitHub Actions CI and Pages deployment evidence.
- GitHub Actions CI and Pages deployment evidence for commit [`a0d8da8`](https://github.com/chandrakantdubey/repoready/commit/a0d8da8).
- Fresh global installation from an npm tarball in an isolated `/tmp` prefix, with version and scan output verified; this exposed and then verified the fix for the POSIX global-bin symlink entry point.
- Downloaded the public 0.2.0 and 0.3.0 GitHub Release assets, verified SHA-256 sidecars, installed from release URLs, and connected MCP clients to confirm the packaged read-only tools.
- Published 0.4.0 as an unprefixed GitHub release; verified its SHA-256 sidecar, clean global install, CLI version/scan, and MCP entry point. The `v*` npm publishing workflow was not triggered.
- Updated the live page to link the current release and explain bounded metadata reads; verified the deployed HTML and ran the 42-case docs/code consistency matrix.
- Replaced Pages action pins that triggered Node 20 deprecation notices with full SHAs for official Node 24 releases; the subsequent deploy succeeded without that notice.
- Captured the user’s stated problem—local Node.js/Python versions differ from CI—and aligned the demo with `.tool-versions`; local typecheck and the Python-enabled 44-case suite passed while preparing 0.5.0.
- Completed issue #30: researched the official asdf and mise `.tool-versions` format and shipped bounded, static parsing for Node.js/Python requests with source-line evidence in 0.5.0; local checks, all nine CI jobs, release checksum, clean installation, and demo scan passed. [Issue #30](https://github.com/chandrakantdubey/repoready/issues/30)
- Completed issue #31: compared local project pins/ranges with `actions/setup-node` and `actions/setup-python`, including supported semver/range forms and simple matrices; preserved workflow line evidence and kept aliases/dynamic cases unevaluated. [Commit `0af9432`](https://github.com/chandrakantdubey/repoready/commit/0af9432), [nine-job CI](https://github.com/chandrakantdubey/repoready/actions/runs/47063825577), [Pages deploy](https://github.com/chandrakantdubey/repoready/actions/runs/47063825573), [release 0.6.0](https://github.com/chandrakantdubey/repoready/releases/tag/0.6.0).
- Added [product-validation targets](VALIDATION_PLAN.md) and issue #32 for an independently labeled accuracy benchmark and five consented developer sessions; no external effectiveness results have been collected.
- Added an explicit Python 3.12 acceptance probe to every CI OS, asserted source-file paths for both Python metadata formats, and verified the deployed landing page after repairing Pages artifact ordering.
- npm registry and upstream documentation research to select a PEP 440 parser compatible with the project’s Node.js range.
- Official MCP TypeScript SDK v2 and Codex configuration research; local client/server stdio integration test.
- Read-only inspection of three immutable public Compose files; documented observed syntax and kept the compatibility review separate from developer pain validation.
- Published 0.5.0 with a portable SHA-256 sidecar; downloaded the public assets, verified the checksum, installed into a clean prefix, checked `repoready --version`, and scanned the demo to confirm `.tool-versions` evidence on line 1.
- Verified the 0.5.0 nine-job CI matrix and Pages deployment; checked the deployed page returns HTTP 200 and advertises the current release.
- Built and released 0.6.0 with local-to-GitHub Actions parity; verified its downloaded checksum sidecar, fresh global install, two source-line findings, nine-job CI matrix, live JSON report, and Pages deployment.

Record the task, files/commits, checks run, actual outcome, and human review. Do not include private chain-of-thought or confidential data.

## Model and reasoning-effort log

| Date | Work | Model | Reasoning effort | Evidence |
|---|---|---|---|---|
| 2026-12-02 | Repository setup, competition compliance review, semver support, and baseline tests | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Commits](https://github.com/chandrakantdubey/repoready/commits/main), [tests](../test/scan.test.js) |
| 2026-12-02 | Python PEP 440/TOML checks, per-command interpreter discovery, and five additional regression cases | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Commit 1d0fb20](https://github.com/chandrakantdubey/repoready/commit/1d0fb20), [CI run](https://github.com/chandrakantdubey/repoready/actions/runs/46831177111) |
| 2026-12-02 | Read-only Codex MCP server, selected-workspace boundary checks, and stdio integration coverage | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Commit 4a4c4e8](https://github.com/chandrakantdubey/repoready/commit/4a4c4e8), [nine-job CI run](https://github.com/chandrakantdubey/repoready/actions/runs/46833142890), local npm package dry run |
| 2026-12-02 | GitHub Actions onboarding guide/workflow, site integration page, and workflow safety assertion | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Commit a0d8da8](https://github.com/chandrakantdubey/repoready/commit/a0d8da8), [nine-job CI run](https://github.com/chandrakantdubey/repoready/actions/runs/46833877146), [Pages deployment](https://github.com/chandrakantdubey/repoready/actions/runs/46833877441) |
| 2026-12-02 | Fixed the global CLI symlink entry point, executable package mode, and release-tarball setup; closed the two verified onboarding/site issues | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Commit 2847181](https://github.com/chandrakantdubey/repoready/commit/2847181), [17-test nine-job CI run](https://github.com/chandrakantdubey/repoready/actions/runs/46836842184), [Pages deployment](https://github.com/chandrakantdubey/repoready/actions/runs/46836842469) |
| 2026-12-02 | Published and smoke-tested RepoReady 0.1.0 from a versioned GitHub Release tarball; verified CLI scan, MCP tools, and downloaded artifact checksum | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Release](https://github.com/chandrakantdubey/repoready/releases/tag/0.1.0), [17-test nine-job CI run](https://github.com/chandrakantdubey/repoready/actions/runs/46837417453), [SHA-256 asset](https://github.com/chandrakantdubey/repoready/releases/download/0.1.0/repoready-env-check-0.1.0.tgz.sha256) |
| 2026-12-02 | Added and released versioned environment policy, fixed Windows case-insensitive duplicate names, and verified the public 0.2.0 CLI/MCP tarball | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Release](https://github.com/chandrakantdubey/repoready/releases/tag/0.2.0), [26-test nine-job CI run](https://github.com/chandrakantdubey/repoready/actions/runs/46843976034), [SHA-256 asset](https://github.com/chandrakantdubey/repoready/releases/download/0.2.0/repoready-env-check-0.2.0.tgz.sha256) |
| 2026-12-02 | Added version 2 exact finding suppressions with migration, error protection, and reason redaction; verified the public 0.3.0 CLI/MCP tarball | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Release](https://github.com/chandrakantdubey/repoready/releases/tag/0.3.0), [30-test nine-job CI run](https://github.com/chandrakantdubey/repoready/actions/runs/46846223822), [SHA-256 asset](https://github.com/chandrakantdubey/repoready/releases/download/0.3.0/repoready-env-check-0.3.0.tgz.sha256) |
| 2026-12-02 | Verified Python detection and source paths across platforms; made Pages deployment wait for artifact completion | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [34-test nine-job CI run](https://github.com/chandrakantdubey/repoready/actions/runs/46848284862), [Pages deployment](https://github.com/chandrakantdubey/repoready/actions/runs/46848284656), [live Docs page](https://chandrakantdubey.github.io/repoready/) |
| 2026-12-02 | Added 19 synthetic repository fixtures with finding, redaction, CLI exit, missing-tool, symlink, and path-boundary assertions; confirmed the full OS/runtime matrix | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Commit 7d9d09d](https://github.com/chandrakantdubey/repoready/commit/7d9d09d), [36-case nine-job CI run](https://github.com/chandrakantdubey/repoready/actions/runs/46852189406) |
| 2026-12-02 | Added the twentieth privacy fixture; removed raw configuration values from findings, hardened metadata reads against symlink swaps, pinned workflow actions, and completed the privacy/path/workflow audit | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Commit 2d228af](https://github.com/chandrakantdubey/repoready/commit/2d228af), [37-case nine-job CI run](https://github.com/chandrakantdubey/repoready/actions/runs/46864891636), [audit issue #23](https://github.com/chandrakantdubey/repoready/issues/23) |
| 2026-12-03 | Added Compose service-shape checks and workspace-contained env_file/bind-source checks using lstat only; covered redaction and no-container execution | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Commit 445f8f3](https://github.com/chandrakantdubey/repoready/commit/445f8f3), [40-case nine-job CI run](https://github.com/chandrakantdubey/repoready/actions/runs/47043023592), [issue #6](https://github.com/chandrakantdubey/repoready/issues/6) |
| 2026-12-03 | Added synthetic end-to-end demo workspace, public sample report, and walkthrough; reviewed three pinned Compose files read-only and documented limits | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Commit 3ea7705](https://github.com/chandrakantdubey/repoready/commit/3ea7705), [41-case CI run](https://github.com/chandrakantdubey/repoready/actions/runs/47044620026), [Pages deployment](https://github.com/chandrakantdubey/repoready/actions/runs/47044620127) |
| 2026-12-03 | Capped supported metadata reads at 1 MiB, reported oversized files without content, and added boundary/redaction coverage | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Commit ec54bc3](https://github.com/chandrakantdubey/repoready/commit/ec54bc3), [42-case nine-job CI run](https://github.com/chandrakantdubey/repoready/actions/runs/47046593057), [issue #29](https://github.com/chandrakantdubey/repoready/issues/29) |
| 2026-12-03 | Prepared and published the synchronized 0.4.0 GitHub tarball with Compose checks, demo content, and bounded metadata reads | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Release](https://github.com/chandrakantdubey/repoready/releases/tag/0.4.0), [release commit `533d363`](https://github.com/chandrakantdubey/repoready/commit/533d363), [42-case CI run](https://github.com/chandrakantdubey/repoready/actions/runs/47048026951), [SHA-256 sidecar](https://github.com/chandrakantdubey/repoready/releases/download/0.4.0/repoready-env-check-0.4.0.tgz.sha256) |
| 2026-12-03 | Updated and redeployed the demo site with the current release link and metadata-read cap | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Commit `ae97dcf`](https://github.com/chandrakantdubey/repoready/commit/ae97dcf), [42-case CI run](https://github.com/chandrakantdubey/repoready/actions/runs/47048658199), [Pages deployment](https://github.com/chandrakantdubey/repoready/actions/runs/47048657923), [live site](https://chandrakantdubey.github.io/repoready/) |
| 2026-12-03 | Moved pinned Pages actions to Node 24 releases after the deployment runtime deprecation notice | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Commit `e54d1c3`](https://github.com/chandrakantdubey/repoready/commit/e54d1c3), [42-case CI run](https://github.com/chandrakantdubey/repoready/actions/runs/47049383418), [Pages deployment without the notice](https://github.com/chandrakantdubey/repoready/actions/runs/47049383391), [configure-pages v6](https://github.com/actions/configure-pages/releases/tag/v6.0.0), [upload-pages-artifact v5](https://github.com/actions/upload-pages-artifact/releases/tag/v5.0.0), [deploy-pages v5](https://github.com/actions/deploy-pages/releases/tag/v5.0.0) |
| 2026-12-03 | Added and released `.tool-versions` support, verified the downloaded release checksum and clean CLI install, completed the evidence pack, and prepared form fields | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Commit `1ef5238`](https://github.com/chandrakantdubey/repoready/commit/1ef5238), [nine-job CI run](https://github.com/chandrakantdubey/repoready/actions/runs/47053557234), [Pages deployment](https://github.com/chandrakantdubey/repoready/actions/runs/47053557204), [release 0.5.0](https://github.com/chandrakantdubey/repoready/releases/tag/0.5.0), [Evidence Pack](https://github.com/chandrakantdubey/repoready/blob/main/docs/EVIDENCE_PACK.md) |
| 2026-12-03 | Added local-to-GitHub Actions runtime parity, common safe version-range handling, workflow source-line findings, and a privacy-preserving validation plan; shipped and smoke-tested 0.6.0 | GPT-6 (Codex session context) | Not exposed to the agent in the session context; do not infer or backfill | [Commit `0af9432`](https://github.com/chandrakantdubey/repoready/commit/0af9432), [56-case nine-job CI run](https://github.com/chandrakantdubey/repoready/actions/runs/47063825577), [Pages deployment](https://github.com/chandrakantdubey/repoready/actions/runs/47063825573), [release 0.6.0](https://github.com/chandrakantdubey/repoready/releases/tag/0.6.0), [validation plan](VALIDATION_PLAN.md) |

For future sessions, record the model and effort label shown by the Codex UI. If the interface does not expose one, say so rather than guessing.

## Judging rubric mapping

| Category | Weight | Evidence to maintain |
|---|---:|---|
| Lifecycle coverage and depth | 30% | The eight stage rows above, each with artifacts and decisions |
| Codex capability use and fit | 25% | Codex session log, tool use, MCP integration, and human review decisions |
| Model and reasoning-effort discipline | 20% | Model/effort log with task-to-effort rationale and no fabricated metadata |
| Working result and engineering craft | 15% | Tests, CI, release artifact, setup instructions, safety behavior, and docs |
| Problem worth solving and originality | 10% | Validated user pain and evidence that the focused workflow improves existing setup/debug tools |

## Product validation targets

Regression tests establish behavior for their cases; they do not establish broad accuracy or user impact. The [validation plan](VALIDATION_PLAN.md) sets targets of at least 90% precision and recall across 40 labeled supported cases, correct outcomes for at least 4 of 5 developers, and at least 50% median diagnosis-time improvement. No independent benchmark or participant results have been collected yet, so none are presented as achieved.

## Submission links

- Public repository: https://github.com/chandrakantdubey/repoready
- Live docs/demo: https://chandrakantdubey.github.io/repoready/
- Runnable CLI release: https://github.com/chandrakantdubey/repoready/releases/tag/0.6.0
- SHA-256 sidecar: https://github.com/chandrakantdubey/repoready/releases/download/0.6.0/repoready-env-check-0.6.0.tgz.sha256
- SHA-256: `c392f40ca35cc93a9bf2b900daa90f965e5387df63981996726b305bd44295d6`
- Current walkthrough: https://github.com/chandrakantdubey/repoready/blob/main/docs/DEMO_WALKTHROUGH.md
- Current sample report: https://chandrakantdubey.github.io/repoready/demo-report.json
- npm registry package: not published yet; npm trusted publisher setup remains open.
- Submission form: https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform
- Formal window: one month from the workshop date. User-provided workshop date: 2026-11-15; calculated deadline: 2026-12-15.

## Form fields ready to copy

The official form asks for email, name, Codex account email, workshop attendance date, project title, repository, evidence pack, and a live URL or runnable release. Personal identity fields must be entered by the participant in the form.

- Workshop attendance date: November 15, 2026
- Project title: RepoReady
- GitHub repository: https://github.com/chandrakantdubey/repoready
- Codex Evidence Pack: https://github.com/chandrakantdubey/repoready/blob/main/docs/EVIDENCE_PACK.md
- Live project URL: https://chandrakantdubey.github.io/repoready/
- Runnable release: https://github.com/chandrakantdubey/repoready/releases/tag/0.6.0
- Submission status: not submitted.
