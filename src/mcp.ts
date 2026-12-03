import { realpath, stat } from "node:fs/promises";
import path from "node:path";
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";
import { scanWorkspace } from "./scan.js";
import type { Finding, ScanResult } from "./types.js";

const findingSchema = z.object({
  code: z.string(),
  severity: z.enum(["error", "warning", "info"]),
  title: z.string(),
  detail: z.string(),
  evidence: z.string(),
  recommendation: z.string(),
  file: z.string().optional(),
  line: z.number().optional(),
});

const scanOutputSchema = z.object({
  schemaVersion: z.literal(1),
  root: z.string(),
  scannedAt: z.string(),
  detectedProjects: z.array(z.string()),
  findings: z.array(findingSchema),
  summary: z.object({ error: z.number(), warning: z.number(), info: z.number() }),
});

const detailsOutputSchema = z.object({
  schemaVersion: z.literal(1),
  root: z.string(),
  findings: z.array(findingSchema),
});

interface WorkspaceScan {
  rootLabel: string;
  result: ScanResult;
}

function isInside(parent: string, candidate: string): boolean {
  const relative = path.relative(parent, candidate);
  return relative === "" || (
    relative !== ".." &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

function toolError(message: string) {
  return { content: [{ type: "text" as const, text: message }], isError: true };
}

function presentResult(result: ScanResult, rootLabel: string): ScanResult {
  const findings: Finding[] = result.findings.map((finding) => finding.code === "NO_SUPPORTED_PROJECT_FOUND"
    ? { ...finding, evidence: `${rootLabel}: no supported project configuration was found` }
    : finding);
  return { ...result, root: rootLabel, findings };
}

async function resolveWorkspaceScan(workspaceRoot: string, relativeRoot: string): Promise<WorkspaceScan> {
  if (path.isAbsolute(relativeRoot)) throw new Error("Use a path relative to the configured workspace.");

  const requested = path.resolve(workspaceRoot, relativeRoot);
  if (!isInside(workspaceRoot, requested)) throw new Error("The requested path is outside the configured workspace.");

  let target: string;
  try {
    target = await realpath(requested);
  } catch {
    throw new Error("The requested path does not exist or cannot be read.");
  }
  if (!isInside(workspaceRoot, target)) throw new Error("The requested path resolves outside the configured workspace.");

  try {
    const info = await stat(target);
    if (!info.isDirectory()) throw new Error("The requested path is not a directory.");
  } catch (error) {
    if (error instanceof Error && error.message === "The requested path is not a directory.") throw error;
    throw new Error("The requested path does not exist or cannot be read.");
  }

  const rootLabel = path.relative(workspaceRoot, target).split(path.sep).join("/") || ".";
  return {
    rootLabel,
    result: presentResult(await scanWorkspace({ root: target }), rootLabel),
  };
}

export function createRepoReadyMcpServer(workspaceRoot: string): McpServer {
  const server = new McpServer({ name: "repoready", version: "0.6.0" });

  server.registerTool(
    "scan_workspace",
    {
      title: "Scan workspace setup",
      description: "Read-only scan of supported setup metadata under the configured workspace. Does not read .env values, run project scripts, install packages, start containers, write files, or access the network. The root must be relative to the workspace.",
      inputSchema: z.object({ root: z.string().min(1).max(1_024).default(".") }),
      outputSchema: scanOutputSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ root }) => {
      try {
        const { result } = await resolveWorkspaceScan(workspaceRoot, root);
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
          structuredContent: result,
        };
      } catch (error) {
        return toolError(error instanceof Error ? error.message : "Unable to scan the requested workspace path.");
      }
    },
  );

  server.registerTool(
    "get_finding_details",
    {
      title: "Get finding details",
      description: "Repeat a read-only scan under the configured workspace and return all findings with the requested code. The root must be relative to the workspace.",
      inputSchema: z.object({
        code: z.string().min(1).max(128),
        root: z.string().min(1).max(1_024).default("."),
      }),
      outputSchema: detailsOutputSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ code, root }) => {
      try {
        const { result, rootLabel } = await resolveWorkspaceScan(workspaceRoot, root);
        const findings = result.findings.filter((finding) => finding.code === code);
        if (findings.length === 0) return toolError(`No finding with code ${code} was found in this scan.`);
        const details = { schemaVersion: 1 as const, root: rootLabel, findings };
        return {
          content: [{ type: "text", text: JSON.stringify(details, null, 2) }],
          structuredContent: details,
        };
      } catch (error) {
        return toolError(error instanceof Error ? error.message : "Unable to inspect the requested workspace path.");
      }
    },
  );

  return server;
}

export async function startRepoReadyMcpServer(selectedRoot: string): Promise<void> {
  let workspaceRoot: string;
  try {
    workspaceRoot = await realpath(path.resolve(selectedRoot));
    const info = await stat(workspaceRoot);
    if (!info.isDirectory()) throw new Error("The selected workspace is not a directory.");
  } catch (error) {
    if (error instanceof Error && error.message === "The selected workspace is not a directory.") throw error;
    throw new Error("The selected workspace does not exist or cannot be read.");
  }

  serveStdio(() => createRepoReadyMcpServer(workspaceRoot), {
    onerror: (error) => process.stderr.write(`RepoReady MCP error: ${error.message}\n`),
  });
}
