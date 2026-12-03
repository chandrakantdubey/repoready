# RepoReady: Development and Deployment Plan

**Status:** RepoReady 0.6.0 is shipped and verified; independent developer validation remains open, and the official form remains unsubmitted.
**Product name:** RepoReady
**GitHub repository:** `chandrakantdubey/repoready`
**npm package:** `repoready-env-check` (not published as of 2026-12-03; npm registry returned 404 on 2026-12-02)
**Target:** A useful, public, solo-built release for the Build with Codex challenge
**Workshop date:** 2026-11-15
**Submission deadline:** 2026-12-15 (one month from the workshop date, as stated in the official challenge materials)
**Working target:** Finish the complete submission by 2026-12-05 or 2026-12-06, as requested
**Schedule:** Work through the official eight stages at the pace needed. No week-based sprint plan.

## Initial project setup completed

- Public repository created and pushed: <https://github.com/chandrakantdubey/repoready>.
- GitHub Pages site deployed: <https://chandrakantdubey.github.io/repoready/>.
- The initial runnable CLI release 0.4.0 was published from [commit `533d363`](https://github.com/chandrakantdubey/repoready/commit/533d363); its verification is historical. The current [0.6.0 GitHub tarball release](https://github.com/chandrakantdubey/repoready/releases/tag/0.6.0) adds local-to-CI runtime parity. Its portable [SHA-256 sidecar](https://github.com/chandrakantdubey/repoready/releases/download/0.6.0/repoready-env-check-0.6.0.tgz.sha256) was downloaded and verified; a fresh global install reported version 0.6.0 and found both demo CI mismatches. npm registry publishing remains optional because trusted-publisher setup is not configured.
- Milestone groups, project labels, and the issue backlog are available in the repository.
- CI builds and type-checks the project on the configured operating-system/runtime matrix.
- Vulnerability reporting, Dependabot alerts, and automated security updates are enabled.
- Automated test suite has 56 cases across 23 checked-in synthetic repository fixtures, including asdf/mise runtime pins, GitHub Actions version ranges/matrices, conflicts, line evidence, bounded reads, redaction, Compose references, schema, symlinks, and workspace boundaries. `npm run typecheck` passed; the Python-enabled local suite passed 55 tests with one expected Windows-only skip; [all nine 0.6.0 CI jobs passed](https://github.com/chandrakantdubey/repoready/actions/runs/47063825577).
- The local MCP server is implemented with read-only scan/detail tools and a canonical workspace boundary.
- The synthetic Node/Python/Compose/Actions walkthrough and schema-valid JSON report are deployed publicly. The site links to release 0.6.0 and demonstrates two workflow parity findings; the [0.6.0 Pages deployment](https://github.com/chandrakantdubey/repoready/actions/runs/47063825573) succeeded, the page returned HTTP 200, and the live report showed both CI findings.
- Updated the Pages deployment workflow to immutable Node 24-compatible releases: [configure-pages v6](https://github.com/actions/configure-pages/releases/tag/v6.0.0), [upload-pages-artifact v5](https://github.com/actions/upload-pages-artifact/releases/tag/v5.0.0), and [deploy-pages v5](https://github.com/actions/deploy-pages/releases/tag/v5.0.0).

## Latest completed build milestone

- [Issue #30](https://github.com/chandrakantdubey/repoready/issues/30) added static support for numeric Node.js and Python pins in `.tool-versions`, the shared file read by asdf and mise. It reads the file once under the 1 MiB cap, uses the first declared request for each supported runtime, and reports source lines. Aliases and selectors remain informational. Local typecheck, Python-enabled regression suite, all nine CI jobs, the public 0.5.0 release checksum, clean installation, demo scan, and Pages deployment passed.
- [Issue #31](https://github.com/chandrakantdubey/repoready/issues/31) adds read-only comparison of local runtime pins/ranges with `actions/setup-node` and `actions/setup-python`, including supported semver/PEP 440 inputs, simple matrix axes, shared files, and source-line evidence. Moving aliases and dynamic expressions stay informational. Typecheck, the 56-case suite, all nine CI jobs, the public 0.6.0 checksum, clean install, demo scan, and Pages deployment passed.

## Next product milestone

- [Issue #32](https://github.com/chandrakantdubey/repoready/issues/32) is the next product milestone: independently measure parity accuracy and developer diagnosis time. Targets and a privacy-preserving protocol are recorded in the [validation plan](VALIDATION_PLAN.md); no participant results are claimed yet.

## 1. Product decision

RepoReady is a cross-platform developer setup checker. It helps answer: “Why does this repository fail to run on this machine, and what is the safest next step?”

It reads a repository’s declared runtimes and project configuration, checks the local machine, and returns findings with evidence and repair guidance. Developers can run it locally, add it to GitHub Actions, or let Codex call its read-only tools through MCP.

The user identified the motivating frustration as local Node.js/Python versions differing from CI. RepoReady checks the active runtimes against project declarations and compares those declarations with supported GitHub Actions setup inputs, reporting mismatches with source locations and next steps. It complements environment managers and hosted environments rather than requiring a migration. Validate broader frequency and effectiveness with more developers before claiming the problem is widely solved.

### Early configuration compatibility review

On 2026-12-03, a read-only review of three pinned public Compose configurations found patterns that shape the supported subset: [n8n](https://github.com/n8n-io/n8n/blob/4233092c8cbe0d1fe60f5dee25627a28c1f1fbc5/docker/get-n8n-compose.yml) uses environment-file references, variable-based image tags, and named volumes; [Immich](https://github.com/immich-app/immich/blob/1bcde409f6148efbc3af0134f201050fcc1ff9cb/docker/docker-compose.yml) uses list-form `env_file`, interpolated host paths, and named volumes; [Outline](https://github.com/outline/outline/blob/731d681c26ff249a1916d540d6e5fe38b52dcbcc/docker-compose.yml) interpolates port values. This was static file inspection only: no repositories were cloned or executed, and no scanner output or developer task was evaluated. These examples confirm configuration patterns, not the frequency or severity of the user pain. Validate that with developers before treating the product-positioning hypothesis as proven.

### Primary user and job

- **User:** A developer onboarding to, maintaining, or switching between Node.js/Python repositories, especially where Docker Compose is involved.
- **Job:** Find the concrete reason a project’s setup differs across a developer machine and CI, and get a safe, verifiable next step.
- **Success:** A developer can run one command, understand the highest-impact finding from its evidence, apply a fix themselves, and rerun the scan to see the result.

## 2. MVP scope

### Include

1. **Local CLI:** `repoready scan` checks the current repository and machine. It works without an account or network connection after installation.
2. **Initial ecosystems:** Node.js and Python project metadata, including `.tool-versions` declarations shared by asdf and mise, plus Docker Compose configuration checks. Keep the supported configuration list explicit and documented.
3. **Useful findings:** Runtime/version mismatches, conflicting package-manager or lockfile signals, missing declared environment-variable names, malformed or inconsistent project configuration, and Docker Compose issues that can be identified without starting containers.
4. **Evidence-first output:** Each finding includes severity, what was detected, where the evidence came from, a suggested next step, and whether the finding is certain or advisory.
5. **Output formats:** Human-readable terminal output, JSON for scripts, and GitHub Actions annotations plus a job summary. Include setup and troubleshooting guidance for common runtime, Python, environment, and Compose findings.
6. **CI integration:** A documented GitHub Actions workflow that runs RepoReady on pushes and pull requests. It uses a read-only `GITHUB_TOKEN` only if a future feature needs it; the MVP needs no token or API access.
7. **Codex integration:** A local, stdio MCP server exposing read-only tools such as `scan_workspace` and `get_finding_details`. Codex can request a scan and use the evidence in its explanation; RepoReady itself does not call a model.
8. **Runnable public release:** Attach a versioned CLI tarball and checksum to GitHub Releases; npm publication is a follow-up, not a submission prerequisite. Publish a small documentation/demo site with a sample scan report so judges can inspect the result without installing anything.

### Keep out of the first release

- Automatic installation, configuration edits, container startup, or other machine changes.
- Reading or printing secret values; RepoReady may compare environment-variable **names** only.
- A hosted dashboard, user accounts, telemetry, or a backend service.
- A general-purpose AI agent, model API requirement, PR-comment bot, or cloud credential management.
- Support for every language, package manager, CI provider, and operating system. Add an adapter only when it can be documented and demonstrated reliably.

### CLI contract (proposed)

```sh
repoready scan --root /path/to/project
repoready scan --root /path/to/project --format json
repoready scan --root /path/to/project --strict
```

Install the CLI from the versioned GitHub Release tarball; use the source checkout commands in the README while the release artifact is being prepared.

Default scans are read-only and do not run project scripts. A strict mode returns a failing exit code for configured blocking findings; advisory findings remain visible without failing CI. Exact severities and exit codes will be part of the product specification before implementation.

## 3. Technical design

### Stack

- **Language/runtime:** TypeScript on Node.js. Target supported LTS releases at implementation time; as of this plan, Node.js 22, 24, and 26 are listed as LTS. Set the package engine range and CI matrix deliberately when the repository is initialized.
- **Distribution:** One npm package with CLI and MCP entry points; no monorepo for the MVP. For the initial runnable handoff, attach the npm tarball to a GitHub Release; publish to npm after trusted publishing is configured.
- **MCP:** Use the TypeScript MCP v2 server package and stdio transport for local Codex use. The SDK is a separate local process, not a remote service; exact versions are pinned in `package-lock.json`.
- **Configuration parsing:** Use maintained parsers for supported formats, selected at repository setup. Lock dependency versions and include representative fixtures.
- **Documentation/demo:** Static documentation and sample output deployed with GitHub Pages.

### Suggested module boundaries

```text
src/
  cli/          argument parsing and command entry points
  core/         finding schema, severity, scan orchestration
  detectors/    project and configuration discovery
  checks/       Node, Python, environment-name, and Compose checks
  adapters/     filesystem, process probes, and CI environment
  reporters/    terminal, JSON, and GitHub Actions output
  mcp/          read-only MCP server tools
```

Core checks should receive explicit inputs and return structured findings. Keep filesystem/process access in adapters so checks are easy to reason about and don’t quietly gain side effects. No database or hosted server is needed; the Codex integration runs as a local stdio process.

### Safety and privacy rules

- Read repository metadata and configuration only; never load the contents of `.env` files or print environment-variable values.
- Never run `npm install`, package scripts, arbitrary repository commands, or Docker containers during a default scan.
- Do not change files, start services, access the network, or collect telemetry during a default scan.
- Show file paths and line references for findings where possible; redact values in diagnostic output.
- Keep MCP tools read-only and limit their file access to the selected workspace.
- In GitHub Actions, use the `pull_request` event, least-privilege permissions, no secrets, and no write token. Do not use `pull_request_target` for scanning untrusted PR code.
- Treat parser errors, missing tools, unsupported formats, and permission errors as explicit findings instead of silently guessing.

## 4. Development milestones

Work through these milestones in order, revisiting earlier decisions as evidence changes. No milestone has an assigned week or artificial timebox.

### Milestone 1 — Understand, specify, and establish the project

- Confirm the most common setup failure RepoReady will solve and inspect a small set of representative public or user-owned repositories.
- Review 3–5 representative repositories and record which findings are genuinely actionable; only implement checks with a clear source of truth and expected result. **Progress:** three pinned Compose files have had read-only compatibility review. Their patterns informed scope limits; checking actual RepoReady findings and validating the underlying pain with developers remain open.
- Use the official stage names from the submission form: Understand, Plan, Build, Test, Review, Document, Ship, and Automate. Map one visible artifact and Codex evidence to every stage.
- Write a one-page product spec, threat model, supported-file matrix, CLI behavior, and acceptance criteria.
- Create and configure the public repository; use `gh` to add labels, milestones, and the issue backlog below.
- Scaffold the TypeScript CLI, package scripts, `AGENTS.md`, contribution/security docs, fixture directories, and initial CI.

**Milestone:** A clean checkout can build and run a placeholder scan, and the supported scope is unambiguous.

### Milestone 2 — Build the read-only diagnostic core

- Define the stable finding schema and severity/exit-code rules.
- Detect Node.js and Python projects from documented metadata files.
- Compare declared runtime versions with installed versions.
- Evaluate complete npm semver engine ranges, detect package-manager/lockfile inconsistencies, and compare environment-variable names from `.env.example` and versioned `.repoready.toml` policy without reading values. Version 2 adds exact, reasoned warning/info suppressions with v1 compatibility.
- Build terminal and JSON reports with source paths and actionable guidance.

**Milestone:** A developer can run the CLI against fixture repositories and understand real, evidence-backed findings.

### Milestone 3 — Add integrations and a complete workflow

- Add Docker Compose static checks for the documented service subset and workspace-relative `env_file`/bind references; never read referenced contents or start containers.
- Add GitHub Actions output using annotations and `GITHUB_STEP_SUMMARY`.
- Document a minimal workflow users can copy into a repository.
- Add the local MCP server and Codex configuration example, exposing only read-only scan/detail tools.
- Create an end-to-end demo repository fixture with intentional setup problems and expected findings.

**Milestone:** The same finding is useful in a terminal, a GitHub Actions run, and a Codex MCP session.

### Milestone 4 — Harden, release, and submit

- Verify typechecking/build and automated fixture checks on Linux, macOS, and Windows, and on the supported Node.js LTS matrix. Install Python 3.12 on each runner for the real interpreter discovery/path acceptance test. Keep Docker-specific checks in a suitable Linux CI job.
- Review privacy, path handling, process spawning, output redaction, and behavior on malformed or unsupported files.
- Finalize README, install instructions, demo walkthrough, known limitations, and screenshots or short capture for the submission.
- Deploy the static docs/demo site to GitHub Pages.
- Publish a checksummed GitHub release and run a fresh-install smoke walkthrough. npm publication is a follow-up after trusted-publisher setup, not a prerequisite for the challenge submission.
- Assemble the Codex Evidence Pack and submission links.

**Milestone:** Public repo, reproducible release, live demo/docs URL, and complete submission evidence.

## 5. Quality and acceptance criteria

The release is ready when all of these are true:

- A fresh user can install and run the CLI using the README, without an API key or account.
- A deliberately misconfigured Node/Python fixture produces the expected finding, evidence location, severity, and next step.
- A clean fixture does not receive a false blocking finding.
- JSON output is stable enough for CI consumers and follows a documented schema.
- GitHub Actions displays a readable summary and fails only under the documented strict/blocking rules.
- The MCP server can scan only the configured workspace and cannot edit files or launch repository commands.
- A scan does not expose `.env` values, mutate the repository, start containers, or require network access.
- A new user can complete the live demo from the documentation page and install the released package.
- Each supported ecosystem has documented limits; unsupported configurations are reported clearly.

## 6. CI and deployment plan

### Continuous integration

On every pull request and push to the default branch:

1. Install dependencies from the lockfile.
2. Run static analysis, formatting checks, and the automated unit/integration suite.
3. Build the package and verify CLI/MCP entry points.
4. Run cross-platform smoke jobs; run Docker Compose checks only where Docker is available.
5. Check documentation links and the generated demo output.

Use the currently supported Node.js LTS versions in the CI matrix. Keep workflow permissions minimal and pin third-party Actions to reviewed immutable revisions where practical.

### Release and hosting

- **npm:** Release on a version tag after CI succeeds. Configure npm trusted publishing with GitHub Actions OIDC instead of a long-lived publish token; npm documents automatic provenance for eligible public packages published this way. Give `id-token: write` only to the publish job.
- **GitHub Releases:** Attach release notes and package metadata; link to npm installation instructions.
- **GitHub Pages:** Deploy static docs and a sample interactive or browsable report through a GitHub Actions workflow. The demo uses fixture data only.
- **GitHub Actions integration for users:** Start with a documented CLI step that writes annotations and a job summary. Consider packaging a dedicated Marketplace Action only if users need it after the first release.
- **Rollback:** If a release is faulty, deprecate or unpublish according to npm policy, tag a patch release, and document the affected version. Keep the previous GitHub release available for a reproducible comparison.

## 7. Draft GitHub issue backlog

Create these as issues after the repository is created. Add labels such as `scope`, `core`, `integration`, `docs`, `security`, `release`, and milestones `MVP`, `Beta`, and `Submission`.

1. **Specify the MVP, supported config files, and threat model** — acceptance rules, eight lifecycle labels, privacy boundaries.
2. **Scaffold the TypeScript CLI and project conventions** — `AGENTS.md`, package scripts, lint/format, contribution and security docs.
3. **Define finding schema and scan/exit-code contract** — stable JSON fields, severities, strict-mode behavior.
4. **Detect Node.js project/runtime mismatches** — supported pin files, package metadata, installed runtime evidence.
5. **Detect Python project/runtime mismatches** — supported metadata and installed-runtime comparison.
6. **Check package-manager and lockfile consistency** — report conflicts without installing dependencies.
7. **Compare declared environment-variable names safely** — keys only; ignore values and support optional variables.
8. **Add Docker Compose static diagnostics** — validate selected structure and safe local references; never read referenced file contents or start containers.
9. **Implement terminal and JSON reporters** — paths, evidence, remediation, exit codes.
10. **Add GitHub Actions annotations and job summary** — no write permissions, no PR comments, fixture workflow.
11. **Add read-only RepoReady MCP server** — local stdio transport, workspace boundary, Codex setup documentation.
12. **Add fixture coverage and cross-platform release checks** — clean, broken, unsupported, and malformed projects.
13. **Publish documentation and sample report to GitHub Pages** — install/run guide and demo walkthrough.
14. **Configure npm OIDC publishing and tagged GitHub releases** — provenance, release checklist, rollback note.
15. **Prepare Build with Codex Evidence Pack and final submission** — stage artifacts, models/reasoning choices, repo/release/demo links.

## 8. Demo and competition evidence

The final demo should tell one clear story:

1. Open a sample repository with a deliberate runtime or configuration mismatch.
2. Run `repoready scan` and show the finding’s evidence and recommended repair.
3. Correct the configuration and rerun to show the finding clear.
4. Run the same check in GitHub Actions and show the summary/annotation.
5. Ask Codex to call the read-only MCP scan and explain the result using the evidence.

Keep a dated development log with the user problem, alternatives considered, scope decisions, model and reasoning-effort choices, Codex capabilities used, review decisions, and actual verification results. Use the eight official stage names in `docs/EVIDENCE_PACK.md`. Do not claim a check or lifecycle step was completed unless its artifact exists.

### Judging rubric alignment

| Competition category | Weight | Evidence in this project |
|---|---:|---|
| Lifecycle coverage and depth | 30% | Stage-by-stage decisions and artifacts for Understand, Plan, Build, Test, Review, Document, Ship, and Automate. |
| Codex capability use and fit | 25% | Codex used throughout the build; MCP integration lets Codex inspect actual RepoReady findings through read-only tools. Record where Codex helped and where human review changed the result. |
| Model and reasoning-effort discipline | 20% | Use stronger/deeper reasoning for architecture, security, and release decisions; use lighter effort for bounded edits. Record model and effort choices in the Evidence Pack. The product has no model API dependency. |
| Working result and engineering craft | 15% | Reproducible CLI installation, deterministic reports, CI, cross-platform checks, privacy limits, documentation, GitHub release, and live demo/docs URL. |
| Problem worth solving and originality | 10% | Focus on evidence-backed diagnosis of real local/CI setup mismatches, with safe guidance that complements existing environment tools. |

The contest assigns the largest weight to lifecycle work and Codex/model discipline, so the Evidence Pack should show the reasoning and verification trail—not just screenshots of the final CLI.

## 9. Main risks and controls

| Risk | Control |
|---|---|
| Scope expands beyond the contest submission window | Deliver the agreed Node.js, Python, and Compose workflow first; defer other ecosystems until after submission. |
| False positives make the product untrusted | Attach source evidence, label uncertainty, provide ignore configuration, and make strict mode opt-in. |
| A diagnostic leaks secrets | Read keys only; never read `.env` contents; redact output and test with fake secret fixtures. |
| MCP or CI executes untrusted repository code | Keep tools read-only, do not run scripts, use `pull_request`, and grant no write token. |
| User environments differ across operating systems | Test supported operating systems and treat unavailable tools as explicit, nonfatal findings. |
| Name is unavailable or already used | Check GitHub/npm naming before repository creation; treat RepoReady as a working title. |
| Contest dates or required evidence differ from this plan | Use the official challenge page and submission form as the source of truth; update this plan when either changes. |

## 10. Decisions and setup notes

- Product focus is local developer setup diagnosis with Node.js, Python, Docker Compose, GitHub Actions, and Codex MCP.
- The public repository `chandrakantdubey/repoready` is created and pushed.
- `repoready` and `repoready-cli` are already published npm package names. `repoready-env-check` returned 404 from the npm registry when checked on 2026-12-02; confirm the name and trusted publisher configuration before an npm release.
- The official form names the eight stages and states submission is due within one month of the workshop. Workshop date supplied by the user: November 15, 2026; calculated target deadline: December 15, 2026.
- At release time, re-check Node.js LTS versions, MCP SDK guidance, and npm trusted-publishing requirements; lock exact dependency/action versions then.

## References

- [Build with Codex challenge and submission requirements](https://www.geeksforgeeks.org/build-with-codex-access-code)
- [Official submission form: eight stages, required tests, and delivery requirements](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform)
- [GitHub Codespaces: configuring a development container](https://docs.github.com/en/codespaces/setting-up-your-project-for-codespaces/adding-a-dev-container-configuration/introduction-to-dev-containers)
- [mise: tool versions, environments, and tasks](https://github.com/jdx/mise)
- [Node.js release schedule](https://nodejs.org/en/about/previous-releases)
- [MCP TypeScript SDK v2](https://ts.sdk.modelcontextprotocol.io/v2/)
- [GitHub Actions job summaries](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands#adding-a-job-summary)
- [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/)
- [GitHub Pages with GitHub Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
