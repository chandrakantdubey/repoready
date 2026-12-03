# Build with Codex Evidence Pack

**Status:** In progress. This file is the evidence index; link each claim to a public artifact and actual result.

## Submission checklist

| Requirement | Status | Evidence |
|---|---|---|
| Public GitHub repository with source and commit history | Complete | [Repository](https://github.com/chandrakantdubey/repoready) |
| `AGENTS.md` in the repository | Complete | [`AGENTS.md`](../AGENTS.md) |
| Automated tests | All 40 cases pass in the nine-job Linux/macOS/Windows × Node 22/24/26 matrix for the Compose diagnostics commit. | [Automated tests](../test/scan.test.js), [CI run](https://github.com/chandrakantdubey/repoready/actions/runs/47043023592) |
| Codex Evidence Pack documenting stages, capabilities, and models | In progress | This file |
| Live URL or runnable release with clear setup | Live Docs page and RepoReady 0.3.0 are public; release checksum, CLI install, version 2 suppression behavior, and MCP tools were verified from the public asset | [Docs/demo](https://chandrakantdubey.github.io/repoready/), [RepoReady 0.3.0 release](https://github.com/chandrakantdubey/repoready/releases/tag/0.3.0), [`README.md`](../README.md) |
| No confidential employer code, customer data, or credentials | Complete for current repository | All fixtures use synthetic data; never add real `.env` values or employer source |

## Official lifecycle stages

The official form names the stages **Understand, Plan, Build, Test, Review, Document, Ship, Automate**. Keep each row linked to a real artifact and update its status as the work progresses.

| Stage | RepoReady artifact/evidence | Status |
|---|---|---|
| Understand | User-described goal, product choice, and market/competition review recorded in the development plan | In progress; validate the pain with representative repositories |
| Plan | Milestone-driven product/deployment plan, threat model, and public issue backlog | Complete for the current scope |
| Build | TypeScript CLI, Node semver checks, Python PEP 440 checks, versioned environment policy and exact suppressions, TOML/Compose parsing and selected local-reference diagnostics, reporters, read-only Codex MCP server, copyable GitHub Actions workflow, and a synthetic acceptance corpus | Compose service-shape checks, metadata-only path checks, and documentation are implemented on commit [`445f8f3`](https://github.com/chandrakantdubey/repoready/commit/445f8f3) |
| Test | Forty Node test-runner cases cover 20 checked-in fixtures for clean projects, mismatches, unsupported syntax, malformed files, missing tools, synthetic secret redaction, and CLI exit contracts, alongside Compose service/path checks, config migration/suppression, Python discovery, MCP boundaries, GitHub annotations, immutable action refs, JSON Schema v1, and docs/code drift | All 40 cases, typecheck, and package build pass in the nine-job Linux/macOS/Windows × Node 22/24/26 matrix. [CI run](https://github.com/chandrakantdubey/repoready/actions/runs/47043023592) |
| Review | Manual source/safety review, review of official competition requirements, install smoke test, and CI review | Privacy/path/workflow and Compose path boundaries were reviewed; the full CI matrix is green. Metadata file-size limits remain a separate hardening follow-up. |
| Document | README, `AGENTS.md`, architecture, threat model, roadmap, deployment guide, and this evidence index | Initial documentation complete; update as scope ships |
| Ship | Public repository, deployed Pages site, and versioned CLI release with setup instructions and checksum | Complete for 0.3.0: [release](https://github.com/chandrakantdubey/repoready/releases/tag/0.3.0); public tarball checksum, global CLI install, exact suppression behavior, and MCP tool discovery verified |
| Automate | GitHub Actions build/typecheck/test, user onboarding example, Pages deployment, Dependabot, and issue bootstrap/sync scripts | Workflows pin actions to full SHAs, disable checkout credential persistence for scan jobs, and keep permissions scoped; the Compose update passed the [nine-job matrix](https://github.com/chandrakantdubey/repoready/actions/runs/47043023592). npm trusted-publisher setup remains open |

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
- Added an explicit Python 3.12 acceptance probe to every CI OS, asserted source-file paths for both Python metadata formats, and verified the deployed landing page after repairing Pages artifact ordering.
- npm registry and upstream documentation research to select a PEP 440 parser compatible with the project’s Node.js range.
- Official MCP TypeScript SDK v2 and Codex configuration research; local client/server stdio integration test.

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
- Runnable CLI release: https://github.com/chandrakantdubey/repoready/releases/tag/0.3.0
- SHA-256 sidecar: https://github.com/chandrakantdubey/repoready/releases/download/0.3.0/repoready-env-check-0.3.0.tgz.sha256
- npm registry package: not published yet; npm trusted publisher setup remains open.
- Submission form: https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform
- Formal window: one month from the workshop date. User-provided workshop date: 2026-11-15; calculated deadline: 2026-12-15.
