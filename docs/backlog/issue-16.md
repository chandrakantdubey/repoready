# Establish cross-platform diagnostic acceptance corpus

<!-- repo-issue-key: cross-platform-corpus -->

## Platform-sensitive probe checklist

Use the nine-job Node.js 22/24/26 × Linux/macOS/Windows CI matrix. Install Python 3.12 with the official `actions/setup-python` action so the runtime probe has a known interpreter on every runner.

| Probe or behavior | Linux | macOS | Windows | Test/evidence |
|---|---|---|---|---|
| Discover an installed Python interpreter | [ ] | [ ] | [ ] | `discovers CI Python and preserves version-source file paths across platforms` |
| Preserve `.python-version` and `pyproject.toml` source paths in findings | [ ] | [ ] | [ ] | Same Python CI acceptance test |
| Compare environment variable names case-sensitively | [ ] | [ ] | Not applicable | `matches environment variable names case-sensitively on macOS and Linux` |
| Compare environment variable names case-insensitively | Not applicable | Not applicable | [ ] | `matches environment variable names case-insensitively on Windows` |
| Exercise global CLI symlink launch | [ ] | [ ] | Not applicable | `runs the CLI through the symlink used by global package bins` |
| Reject MCP paths that resolve outside the selected workspace | [ ] | [ ] | [ ] | Traversal/absolute-path checks on all OS; symlink escape assertion where symlinks are available |

Keep each test's skip condition visible and document platform limits instead of treating an unexecuted test as a pass.
