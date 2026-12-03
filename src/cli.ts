#!/usr/bin/env node
import path from "node:path";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { startRepoReadyMcpServer } from "./mcp.js";
import { renderText, writeGitHubReport } from "./reporters.js";
import { scanWorkspace } from "./scan.js";

type OutputFormat = "text" | "json" | "github";

function help(): string {
  return [
    "RepoReady — evidence-first local setup diagnostics",
    "",
    "Usage:",
    "  repoready scan [--root <path>] [--format text|json|github] [--strict]",
    "  repoready mcp --root <workspace>",
    "  repoready --help",
    "  repoready --version",
    "",
    "Default scans are read-only. They do not run project scripts or start containers.",
    "The .env file is never read; .env.example variable values are not reported.",
  ].join("\n");
}

function parseMcpRoot(args: string[]): string {
  let root: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] !== "--root") throw new Error(`Unknown MCP argument: ${args[index] ?? ""}`);
    const next = args[index + 1];
    if (!next || next.startsWith("--")) throw new Error("mcp --root requires a workspace path");
    if (root !== undefined) throw new Error("mcp accepts only one --root workspace path");
    root = next;
    index += 1;
  }
  if (!root) throw new Error("mcp requires --root to explicitly select a workspace");
  return path.resolve(root);
}

function parseArgs(args: string[]): { root: string; format: OutputFormat; strict: boolean } {
  let root = process.cwd();
  let format: OutputFormat = "text";
  let strict = false;

  for (let index = 0; index < args.length; index += 1) {
    const value = args[index];
    if (value === "--root") {
      const next = args[index + 1];
      if (!next) throw new Error("--root requires a path");
      root = path.resolve(next);
      index += 1;
    } else if (value === "--format") {
      const next = args[index + 1];
      if (next !== "text" && next !== "json" && next !== "github") {
        throw new Error("--format must be one of: text, json, github");
      }
      format = next;
      index += 1;
    } else if (value === "--strict") {
      strict = true;
    } else {
      throw new Error(`Unknown argument: ${value ?? ""}`);
    }
  }

  return { root, format, strict };
}

async function run(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    process.stdout.write(`${help()}\n`);
    return 0;
  }
  if (args.includes("--version")) {
    process.stdout.write("0.5.0\n");
    return 0;
  }

  const [command, ...options] = args;
  if (command === "mcp") {
    await startRepoReadyMcpServer(parseMcpRoot(options));
    return 0;
  }

  if (command !== "scan") {
    process.stderr.write(`${help()}\n`);
    return 2;
  }

  const parsed = parseArgs(options);
  const result = await scanWorkspace({ root: parsed.root });

  if (parsed.format === "json") {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } else if (parsed.format === "github") {
    await writeGitHubReport(result);
    if (!process.env.GITHUB_STEP_SUMMARY) process.stdout.write(`${renderText(result)}\n`);
  } else {
    process.stdout.write(`${renderText(result)}\n`);
  }

  const blocking = parsed.strict
    ? result.findings.some((finding) => finding.severity === "warning" || finding.severity === "error")
    : result.findings.some((finding) => finding.severity === "error");
  return blocking ? 1 : 0;
}

const invokedPath = process.argv[1] ? realpathSync(path.resolve(process.argv[1])) : "";
const thisPath = realpathSync(fileURLToPath(import.meta.url));
if (invokedPath === thisPath) {
  run().then((code) => {
    process.exitCode = code;
  }).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Unknown error";
    process.stderr.write(`RepoReady failed: ${message}\n`);
    process.exitCode = 2;
  });
}
