# RepoReady product validation

The competition score cannot be predicted from test counts. RepoReady needs measured evidence that it finds real runtime drift accurately and helps developers resolve it faster.

## Current evidence and open measurements

| Measure | Current evidence | Target before making an effectiveness claim |
|---|---|---|
| Regression behavior | 56 automated cases; the Python-enabled local run passed 55 and skipped one Windows-only case. | Keep the full suite green on the nine-job Linux/macOS/Windows × Node 22/24/26 matrix. |
| Runtime parity accuracy | Synthetic tests cover direct versions, semver/PEP 440 ranges, matrices, shared files, dynamic inputs, malformed YAML, limits, and symlinks. No labeled benchmark has been run. | At least 90% precision and 90% recall across at least 40 labeled workflow/project cases in the documented supported subset. |
| Developer outcome | No independent usability sessions or diagnosis-time measurements have been recorded. | At least 4 of 5 developers identify the correct cause and next step; median diagnosis time improves by at least 50% against their normal workflow. |
| Safe handling | Regression tests cover redaction, bounded reads, symlink boundaries, workspace limits, and non-execution of project scripts. | Zero secret-canary values in reports and zero project-code execution in the benchmark and usability sessions. |

These are product targets, not current results. Do not describe them as achieved until the evidence is recorded.

## Runtime parity benchmark

Prepare at least 40 labeled cases, with aligned, mismatched, and intentionally unevaluated inputs across Node.js and Python. Include root pins, project ranges, workflow literal versions, semver/PEP 440 requests, simple matrices, shared version files, unsupported aliases, and malformed or adversarial metadata. Keep expected labels independent of RepoReady output.

For the supported cases, record true positives, false positives, and false negatives for `CI_RUNTIME_VERSION_MISMATCH`. Calculate:

- **Precision** = true positives / (true positives + false positives)
- **Recall** = true positives / (true positives + false negatives)

Keep unsupported dynamic cases separate. They pass only when RepoReady clearly marks them unevaluated and does not guess. Include secret canaries in workflow text and verify none appear in JSON, terminal, GitHub annotations, or MCP results.

## Developer sessions

Recruit five developers with different Node.js/Python setup experience. Each participant uses a repository they control and a seeded runtime drift scenario. Compare their normal diagnosis workflow with RepoReady, alternate the order where possible, and record time-to-correct-cause and whether the recommended next step is correct.

Collect only consented, anonymized outcome and timing data. Do not collect source files, environment values, credentials, or participant identities in the report. Publish the method, task descriptions, sample size, results, and limitations alongside any effectiveness claim.

## Evidence log

Add benchmark and session results to the Evidence Pack only after they are run. Keep the raw labeled case set and a short reproducible command in the repository; do not turn synthetic success into a claim of broad real-world validation.
