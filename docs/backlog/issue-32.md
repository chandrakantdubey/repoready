# Measure runtime parity accuracy and developer diagnosis time

<!-- repo-issue-key: product-validation -->

## Why

Passing regression tests proves the implemented cases behave as expected. It does not establish how often RepoReady helps a developer find a real local-to-CI runtime mismatch or whether it reduces diagnosis time.

## Acceptance criteria

- Create at least 40 independently labeled runtime parity cases spanning supported Node.js and Python pins, ranges, workflow matrices, shared version files, and unsupported inputs.
- Report precision and recall for `CI_RUNTIME_VERSION_MISMATCH`; target at least 90% for each on supported cases.
- Include secret-canary, malformed-input, and unsupported-expression cases; verify canaries never appear in reports and unsupported cases remain informational.
- Run consented sessions with five developers using repositories they control; target at least 4/5 correct root-cause and next-step outcomes and at least 50% median diagnosis-time improvement over their normal workflow.
- Record method, sample size, results, and limitations in the Evidence Pack without retaining repositories, environment values, credentials, or participant identities.

## Status

Planned. Automated regression coverage is not a substitute for the benchmark or participant sessions; no external validation results have been collected.
