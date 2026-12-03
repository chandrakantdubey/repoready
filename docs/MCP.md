# Codex MCP integration

RepoReady includes a local MCP server so Codex can request setup scans and inspect findings. It uses MCP over stdio and has no API key or hosted service requirement.

## Build and register the server

From a fresh checkout:

```sh
npm install
npm run build
```

After installing the versioned tarball from [GitHub Releases](https://github.com/chandrakantdubey/repoready/releases), you can register the shorter global command:

```sh
npm install --global https://github.com/chandrakantdubey/repoready/releases/download/0.6.0/repoready-env-check-0.6.0.tgz
codex mcp add repoready -- repoready mcp --root /absolute/path/to/project
```

Register it with Codex, replacing both paths with absolute paths for your checkout and the repository you want RepoReady to inspect:

```sh
codex mcp add repoready -- node /absolute/path/to/repoready/dist/cli.js mcp --root /absolute/path/to/project
codex mcp list
```

The command edits your Codex user configuration. To configure it by hand instead, add this to `~/.codex/config.toml`:

```toml
[mcp_servers.repoready]
command = "node"
args = [
  "/absolute/path/to/repoready/dist/cli.js",
  "mcp",
  "--root",
  "/absolute/path/to/project",
]
cwd = "/absolute/path/to/repoready"
```

Restart or reload the Codex client after changing its MCP configuration. The server must be built and its npm dependencies installed at the checkout path in the configuration.

## Tools

- `scan_workspace(root = ".")` scans the configured workspace or a relative subdirectory and returns a structured scan result.
- `get_finding_details(code, root = ".")` runs the same scan and returns all findings with that code.

Both tools reuse the CLI scanner. They read only supported configuration files and fixed runtime version probes. They do not read `.env` files, execute repository scripts, install packages, start containers, write files, or access the network.

The `--root` argument sets the outer boundary. Tool paths must be relative to that directory. RepoReady rejects absolute paths, `..` traversal, missing paths, and symlinks that resolve outside the selected workspace. Returned scan roots are relative so the tool does not disclose the workspace’s absolute path.

The MCP server uses stdout only for protocol messages; diagnostics go to stderr. Findings are still passed to the configured Codex host, where the model can use them to answer the user.
