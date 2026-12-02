import assert from "node:assert/strict";
import { access, mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { scanWorkspace } from "../dist/scan.js";

const temporaryRoots = new Set();

async function makeWorkspace(files) {
  const root = await mkdtemp(path.join(os.tmpdir(), "repoready-test-"));
  temporaryRoots.add(root);
  for (const [relativePath, contents] of Object.entries(files)) {
    const absolutePath = path.join(root, relativePath);
    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, contents, "utf8");
  }
  return root;
}

after(async () => {
  await Promise.all([...temporaryRoots].map((root) => rm(root, { recursive: true, force: true })));
});

test("accepts a Node.js engine range that includes the active runtime", async () => {
  const root = await makeWorkspace({
    "package.json": JSON.stringify({ name: "fixture", engines: { node: ">=22 <27" } }),
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  assert.equal(result.findings.some((item) => item.code === "NODE_ENGINE_RANGE_MISMATCH"), false);
  assert.equal(result.findings.some((item) => item.code === "NODE_ENGINE_RANGE_INVALID"), false);
});

test("reports a Node.js engine range that excludes the active runtime", async () => {
  const root = await makeWorkspace({
    "package.json": JSON.stringify({ name: "fixture", engines: { node: "<1" } }),
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  assert.ok(result.findings.some((item) => item.code === "NODE_ENGINE_RANGE_MISMATCH"));
});

test("evaluates semver unions and prerelease-aware ranges", async () => {
  const major = Number(process.versions.node.split(".")[0]);
  const range = `<1 || >=${major}.0.0-alpha.0 <${major + 1}.0.0`;
  const root = await makeWorkspace({
    "package.json": JSON.stringify({ name: "fixture", engines: { node: range } }),
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  assert.equal(result.findings.some((item) => item.code === "NODE_ENGINE_RANGE_MISMATCH"), false);
  assert.equal(result.findings.some((item) => item.code === "NODE_ENGINE_RANGE_INVALID"), false);
});

test("reports invalid Node.js engine syntax instead of guessing", async () => {
  const root = await makeWorkspace({
    "package.json": JSON.stringify({ name: "fixture", engines: { node: "this is not semver" } }),
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  assert.ok(result.findings.some((item) => item.code === "NODE_ENGINE_RANGE_INVALID"));
});

test("detects conflicting lockfiles and package-manager declarations", async () => {
  const root = await makeWorkspace({
    "package.json": JSON.stringify({ name: "fixture", packageManager: "pnpm@9.0.0" }),
    "package-lock.json": "{}",
    "pnpm-lock.yaml": "lockfileVersion: '9.0'\n",
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  assert.ok(result.findings.some((item) => item.code === "NODE_MULTIPLE_LOCKFILES"));
  assert.ok(result.findings.some((item) => item.code === "NODE_PACKAGE_MANAGER_MISMATCH"));
});

test("reports missing environment names without exposing template or local values", async () => {
  const root = await makeWorkspace({
    ".env.example": "PRIVATE_API_TOKEN=template-value-never-report\nOPTIONAL_MODE=\n",
    ".env": "PRIVATE_API_TOKEN=local-secret-never-read\n",
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  const report = JSON.stringify(result);
  assert.ok(result.findings.some((item) => item.code === "ENVIRONMENT_VARIABLE_NAME_MISSING"));
  assert.equal(report.includes("template-value-never-report"), false);
  assert.equal(report.includes("local-secret-never-read"), false);
});

test("parses Compose files without running containers and suppresses parser snippets", async () => {
  const validRoot = await makeWorkspace({
    "compose.yaml": "services:\n  web:\n    image: example/web\n    command: [\"echo\", \"never-run\"]\n",
  });
  const validResult = await scanWorkspace({ root: validRoot, environmentNames: [] });
  assert.ok(validResult.findings.some((item) => item.code === "COMPOSE_CONFIG_PARSED"));

  const invalidRoot = await makeWorkspace({
    "compose.yaml": "services:\n  web: [secret-parser-fragment\n",
  });
  const invalidResult = await scanWorkspace({ root: invalidRoot, environmentNames: [] });
  const report = JSON.stringify(invalidResult);
  assert.ok(invalidResult.findings.some((item) => item.code === "COMPOSE_YAML_INVALID"));
  assert.equal(report.includes("secret-parser-fragment"), false);
});

test("does not execute package scripts while scanning", async () => {
  const marker = path.join(os.tmpdir(), `repoready-script-${process.pid}-${Date.now()}`);
  const root = await makeWorkspace({
    "package.json": JSON.stringify({
      name: "untrusted-fixture",
      scripts: { preinstall: `node -e \"require('fs').writeFileSync('${marker}', 'ran')\"` },
    }),
  });
  await scanWorkspace({ root, environmentNames: [] });
  await assert.rejects(access(marker));
});
