# Build with Codex Evidence Pack

**Status:** In progress. This file is the evidence index; link each claim to a public artifact and actual result.

## Submission checklist

| Requirement | Status | Evidence |
|---|---|---|
| Public GitHub repository with source and commit history | Complete | [Repository](https://github.com/chandrakantdubey/repoready) |
| `AGENTS.md` in the repository | Complete | [`AGENTS.md`](../AGENTS.md) |
| Automated tests | The 44-case suite passes locally with the Python-specific cases enabled: 43 pass and one expected Windows-only skip. Cross-platform CI for 0.5.0 is pending. | [Automated tests](../test/scan.test.js), latest CI pending |
| Codex Evidence Pack documenting stages, capabilities, and models | In progress | This file |
| Live URL or runnable release with clear setup | A prior runnable release and live site are public. The synchronized 0.5.0 source, release, checksum, and site deployment are being prepared. | [Docs/demo](https://chandrakantdubey.github.io/repoready/), [walkthrough](https://github.com/chandrakantdubey/repoready/blob/main/docs/DEMO_WALKTHROUGH.md), [sample JSON](https://chandrakantdubey.github.io/repoready/demo-report.json), [GitHub Releases](https://github.com/chandrakantdubey/repoready/releases), [`README.md`](../README.md) |
| No confidential employer code, customer data, or credentials | Complete for current repository | All fixtures use synthetic data; never add real `.env` values or employer source |

## Official lifecycle stages

The official form names the stages **Understand, Plan, Build, Test, Review, Document, Ship, Automate**. Keep each row linked to a real artifact and update its status as the work progresses.

| Stage | RepoReady artifact/evidence | Status |
|---|---|---|
| Understand | User-stated frustration: local Node.js/Python versions differ from CI; read-only compatibility review of [asdf](https://asdf-vm.com/guide/introduction.html), [mise](https://mise.jdx.dev/dev-tools/versions.html), and three pinned Compose files from [n8n](https://github.com/n8n-io/n8n/blob/4233092c8cbe0d1fe60f5dee25627a28c1f1fbc5/docker/get-n8n-compose.yml), [Immich](https://github.com/immich-app/immich/blob/1bcde409f6148efbc3af0134f201050fcc1ff9cb/docker/docker-compose.yml), and [Outline](https://github.com/outline/outline/blob/731d681c26ff249a1916d540d6e5fe38b52dcbcc/docker-compose.yml) | The personal problem and initial format compatibility are recorded. Broader frequency and effectiveness still need developer validation. |
| Plan | Milestone-driven product/deployment plan, threat model, and public issue backlog | Complete for the current scope |
| Build | TypeScript CLI, Node semver checks, Python PEP 440 checks, asdf/mise `.tool-versions` pins, environment policy, Compose diagnostics, reporters, read-only Codex MCP, GitHub Actions workflow, synthetic corpus | Demo and sample report now show a `.tool-versions` Node mismatch; the 0.5.0 artifact and site update are pending CI. |
| Test | 44 Node test-runner cases over 23 checked-in synthetic repositories, including version-manager aliases, fallback requests, line evidence, pin conflicts, bounded reads, redaction, MCP boundaries, schema, and docs/code drift | `npm run typecheck` passed; `REPOREADY_CI_PYTHON=1 npm test` passed with 43 pass and one expected Windows-only skip. Cross-platform matrix is pending. |
| Review | Source/safety review, official competition requirement review, release smoke test, and CI review | Local typecheck/test passed; new source, demo, and docs are in review. Public CI and release smoke test remain pending. |
| Document | README, `AGENTS.md`, architecture, threat model, roadmap, deployment guide, demo walkthrough, sample workspace, and this evidence index | The 0.5.0 install instructions, demo, support boundaries, personal problem statement, and form-field checklist are being synchronized before publication. |
| Ship | Public repository, deployed Pages site, and versioned CLI release with setup instructions and checksum | Release 0.5.0 and Pages redeployment are pending cross-platform CI. npm publication is optional for the challenge’s runnable-release requirement and remains a follow-up. |
| Automate | GitHub Actions build/typecheck/test, onboarding workflow, Pages, Dependabot, issue bootstrap/sync | Existing workflows use pinned actions and scoped permissions. The 0.5.0 nine-job matrix and Pages deployment are pending. |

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
- Started issue #30: researched the official asdf and mise `.tool-versions` format and implemented bounded, static parsing for Node.js/Python requests with source-line evidence. This remains unverified and unreleased; do not count it as a completed competition stage yet.
- Added an explicit Python 3.12 acceptance probe to every CI OS, asserted source-file paths for both Python metadata formats, and verified the deployed landing page after repairing Pages artifact ordering.
- npm registry and upstream documentation research to select a PEP 440 parser compatible with the project’s Node.js range.
- Official MCP TypeScript SDK v2 and Codex configuration research; local client/server stdio integration test.
- Read-only inspection of three immutable public Compose files; documented observed syntax and kept the compatibility review separate from developer pain validation.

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

For future sessions, record the model and effort label shown by the Codex UI. If the interface does not expose one, say so rather than guessing.

## Judging rubric mapping

| Category | Weight | Evidence to maintain |
|---|---:|---|
| Lifecycle coverage and depth | 30% | The eight stage rows above, each with artifacts and decisions |
| Codex capability use and fit | 25% | Codex session log, tool use, MCP integration, and human review decisions |
| Model and reasoning-effort discipline | 20% | Model/effort log with task-to-effort rationale and no fabricated metadata |
| Working result and engineering craft | 15% | Tests, CI, release artifact, setup instructions, safety behavior, and docs |
| Problem worth solving and originality | 10% | Validated user pain and evidence that the focused workflow improves existing setup/debug tools |

## Submission links

- Public repository: https://github.com/chandrakantdubey/repoready
- Live docs/demo: https://chandrakantdubey.github.io/repoready/
- Runnable CLI release: pending 0.5.0 release
- SHA-256 sidecar: pending 0.5.0 release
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
- Runnable release: add the 0.5.0 release URL after its checksum and clean install are verified.
- Submission status: not submitted.
