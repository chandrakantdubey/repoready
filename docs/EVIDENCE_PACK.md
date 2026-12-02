# Build with Codex Evidence Pack

**Status:** In progress. This file is the evidence index; link each claim to a public artifact and actual result.

## Submission checklist

| Requirement | Status | Evidence |
|---|---|---|
| Public GitHub repository with source and commit history | Complete | [Repository](https://github.com/chandrakantdubey/repoready) |
| `AGENTS.md` in the repository | Complete | [`AGENTS.md`](../AGENTS.md) |
| Automated tests | All 17 cases pass locally and on the nine-job Node 22/24/26 Linux/macOS/Windows matrix | [`test/scan.test.js`](../test/scan.test.js), [CI for `a9d4f81`](https://github.com/chandrakantdubey/repoready/actions/runs/46837080056) |
| Codex Evidence Pack documenting stages, capabilities, and models | In progress | This file |
| Live URL or runnable release with clear setup | Live Docs page deployed; preparing the first runnable CLI release artifact | [Docs/demo](https://chandrakantdubey.github.io/repoready/), [`README.md`](../README.md) |
| No confidential employer code, customer data, or credentials | Complete for current repository | All fixtures use synthetic data; never add real `.env` values or employer source |

## Official lifecycle stages

The official form names the stages **Understand, Plan, Build, Test, Review, Document, Ship, Automate**. Keep each row linked to a real artifact and update its status as the work progresses.

| Stage | RepoReady artifact/evidence | Status |
|---|---|---|
| Understand | User-described goal, product choice, and market/competition review recorded in the development plan | In progress; validate the pain with representative repositories |
| Plan | Milestone-driven product/deployment plan, threat model, and public issue backlog | Complete for the current scope |
| Build | TypeScript CLI, Node semver checks, Python PEP 440 checks, TOML/Compose parsing, reporters, the read-only Codex MCP server, and a copyable GitHub Actions workflow | In progress |
| Test | Seventeen Node test-runner cases cover Node/Python requirements, multi-interpreter detection, secret-safe output, Compose parsing, non-execution of project scripts, MCP stdio/workspace boundaries, GitHub annotation escaping, workflow permissions, and invoking the installed CLI through a symlink | All 17 pass locally and across the nine-job Node 22/24/26 Linux/macOS/Windows matrix for [`a9d4f81`](https://github.com/chandrakantdubey/repoready/actions/runs/46837080056) |
| Review | Manual source/safety review, review of official competition requirements, install smoke test, and CI review | Install path and nine-job matrix reviewed; continue the broader product/privacy review |
| Document | README, `AGENTS.md`, architecture, threat model, roadmap, deployment guide, and this evidence index | Initial documentation complete; update as scope ships |
| Ship | Public repository and deployed Pages site; package tarball is verified through a fresh local global install | GitHub Release publication pending |
| Automate | GitHub Actions build/typecheck/test, user onboarding example, Pages deployment, Dependabot, and issue bootstrap/sync scripts | CI and Pages deployment pass for [`2847181`](https://github.com/chandrakantdubey/repoready/actions/runs/46836842469); npm OIDC publishing still needs registry-side setup |

## Codex capabilities used

For each meaningful session, record the capabilities used and link the output. Examples for the current work include:

- Web research of the official challenge brief and submission form.
- Multi-file code and documentation edits in the shared repository.
- Terminal commands for dependency installation, typechecking, building, and running the test suite.
- Git and GitHub CLI for repository history, issues, workflows, and deployment setup.
- GitHub Actions CI and Pages deployment evidence.
- GitHub Actions CI and Pages deployment evidence for commit [`a0d8da8`](https://github.com/chandrakantdubey/repoready/commit/a0d8da8).
- Fresh global installation from an npm tarball in an isolated `/tmp` prefix, with version and scan output verified; this exposed and then verified the fix for the POSIX global-bin symlink entry point.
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
- Runnable CLI release: package tarball installs and runs locally; public GitHub release is pending. The npm registry package is not published yet.
- Submission form: https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform
- Formal window: one month from the workshop date. User-provided workshop date: 2026-11-15; calculated deadline: 2026-12-15.
