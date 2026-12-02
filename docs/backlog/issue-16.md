# Establish cross-platform diagnostic acceptance corpus

<!-- repo-issue-key: cross-platform-corpus -->

## Platform-sensitive probe checklist

Use the nine-job Node.js 22/24/26 × Linux/macOS/Windows CI matrix. Install Python 3.12 with the official `actions/setup-python` action so the runtime probe has a known interpreter on every runner.

| Probe or behavior | Linux | macOS | Windows | Test/evidence |
|---|---|---|---|---|
| Discover an installed Python interpreter | [x] | [x] | [x] | [`34-test nine-job CI run`](https://github.com/chandrakantdubey/repoready/actions/runs/46848284862) |
| Preserve `.python-version` and `pyproject.toml` source paths in findings | [x] | [x] | [x] | Same Python CI acceptance test |
| Compare environment variable names case-sensitively | [x] | [x] | Not applicable | Same nine-job CI run |
| Compare environment variable names case-insensitively | Not applicable | Not applicable | [x] | Same nine-job CI run |
| Exercise global CLI symlink launch | [x] | [x] | Not applicable | Same nine-job CI run |
| Reject MCP paths that resolve outside the selected workspace | [x] | [x] | [x] | Traversal/absolute path checks on all OS; symlink escape is checked on Linux/macOS |

Keep each test's skip condition visible and document platform limits instead of treating an unexecuted test as a pass.
