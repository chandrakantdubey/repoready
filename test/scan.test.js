import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { access, chmod, mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import Ajv from "ajv";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { parse as parseYaml } from "yaml";
import { inspectWorkspacePath, MAX_METADATA_FILE_BYTES } from "../dist/files.js";
import { FINDING_SEVERITY_BY_CODE, isSuppressibleFindingCode } from "../dist/finding-codes.js";
import { renderMarkdown, renderText, writeGitHubReport } from "../dist/reporters.js";
import { evaluatePythonRequirement, scanWorkspace } from "../dist/scan.js";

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

test("checked-in repository fixtures match their findings, redaction, and CLI contracts", async () => {
  const fixturesRoot = path.join(process.cwd(), "test", "fixtures");
  const manifest = JSON.parse(await readFile(path.join(fixturesRoot, "manifest.json"), "utf8"));
  const cliPath = path.join(process.cwd(), "dist", "cli.js");

  for (const [fixtureName, scenario] of Object.entries(manifest)) {
    if (scenario.requiresPython && process.env.REPOREADY_CI_PYTHON !== "1") continue;
    const root = path.join(fixturesRoot, fixtureName);
    const previousPath = process.env.PATH;
    const hidePython = scenario.pythonRuntime === "missing";
    let result;
    try {
      if (hidePython) process.env.PATH = "";
      result = await scanWorkspace({ root, environmentNames: [] });
    } finally {
      if (previousPath === undefined) delete process.env.PATH;
      else process.env.PATH = previousPath;
    }

    const expectedCounts = new Map();
    for (const expected of scenario.expected) {
      expectedCounts.set(expected.code, (expectedCounts.get(expected.code) ?? 0) + 1);
      assert.ok(result.findings.some((finding) =>
        finding.code === expected.code &&
        finding.severity === expected.severity &&
        (finding.file ?? null) === expected.file &&
        (expected.line === undefined || finding.line === expected.line) &&
        (expected.detailIncludes === undefined || finding.detail.includes(expected.detailIncludes)) &&
        finding.recommendation.includes(expected.recommendationIncludes)
      ), fixtureName + " is missing the expected " + expected.code + " finding");
    }
    for (const [code, count] of Object.entries(scenario.expectedCounts ?? {})) expectedCounts.set(code, count);

    const actualCounts = new Map();
    for (const finding of result.findings) actualCounts.set(finding.code, (actualCounts.get(finding.code) ?? 0) + 1);
    for (const finding of result.findings) {
      if (!expectedCounts.has(finding.code)) continue;
      assert.ok(scenario.expected.some((expected) =>
        expected.code === finding.code &&
        expected.severity === finding.severity &&
        (finding.file ?? null) === expected.file &&
        (expected.line === undefined || finding.line === expected.line) &&
        (expected.detailIncludes === undefined || finding.detail.includes(expected.detailIncludes)) &&
        finding.recommendation.includes(expected.recommendationIncludes)
      ), fixtureName + " has incorrect details for " + finding.code);
    }
    if (scenario.allowAdditionalCodes) {
      for (const [code, count] of expectedCounts) assert.ok((actualCounts.get(code) ?? 0) >= count, fixtureName + " count for " + code);
      for (const code of actualCounts.keys()) {
        assert.ok(expectedCounts.has(code) || scenario.allowAdditionalCodes.includes(code), fixtureName + " unexpected finding " + code);
      }
    } else {
      assert.deepEqual(Object.fromEntries([...actualCounts].sort()), Object.fromEntries([...expectedCounts].sort()), fixtureName + " finding counts");
    }

    const report = JSON.stringify(result);
    const reportViews = [report, renderText(result), renderMarkdown(result)];
    if (scenario.forbiddenText?.length) {
      const originalWrite = process.stdout.write;
      const originalSummaryPath = process.env.GITHUB_STEP_SUMMARY;
      const output = [];
      try {
        delete process.env.GITHUB_STEP_SUMMARY;
        process.stdout.write = (chunk) => {
          output.push(String(chunk));
          return true;
        };
        await writeGitHubReport(result);
      } finally {
        process.stdout.write = originalWrite;
        if (originalSummaryPath === undefined) delete process.env.GITHUB_STEP_SUMMARY;
        else process.env.GITHUB_STEP_SUMMARY = originalSummaryPath;
      }
      reportViews.push(output.join(""));
    }
    for (const forbidden of scenario.forbiddenText ?? []) {
      for (const view of reportViews) {
        assert.equal(view.includes(forbidden), false, fixtureName + " report leaked " + forbidden);
      }
    }

    if (scenario.cli) {
      for (const mode of ["default", "strict"]) {
        const args = [cliPath, "scan", "--root", root, "--format", "json"];
        if (mode === "strict") args.push("--strict");
        const env = hidePython ? { ...process.env, PATH: "" } : process.env;
        const cli = spawnSync(process.execPath, args, { encoding: "utf8", env });
        assert.equal(cli.status, scenario.cli[mode], fixtureName + " " + mode + " CLI exit: " + cli.stderr);
        const cliReport = JSON.parse(cli.stdout);
        for (const forbidden of scenario.forbiddenText ?? []) {
          assert.equal(JSON.stringify(cliReport).includes(forbidden), false, fixtureName + " CLI leaked " + forbidden);
        }
      }
    }
  }
});

test("runs the CLI through the symlink used by global package bins", { skip: process.platform === "win32" }, async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "repoready-bin-test-"));
  temporaryRoots.add(root);
  const binLink = path.join(root, "repoready");
  const cliPath = path.join(process.cwd(), "dist", "cli.js");
  await symlink(cliPath, binLink, "file");

  const result = spawnSync(binLink, ["--version"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), "0.6.0");
});

test("scan results validate against the published JSON schema v1", async () => {
  const root = await makeWorkspace({
    "package.json": JSON.stringify({ name: "schema-fixture", engines: { node: ">=22 <27" } }),
    ".env.example": "PUBLIC_NAME=example-only-secret-value\n",
  });
  const schemaPath = path.join(process.cwd(), "schemas", "scan-result.v1.schema.json");
  const schema = JSON.parse(await readFile(schemaPath, "utf8"));
  const validate = new Ajv({ allErrors: true }).compile(schema);
  const result = await scanWorkspace({ root, environmentNames: [] });

  assert.equal(validate(result), true, new Ajv().errorsText(validate.errors));
  assert.equal(validate({ ...result, schemaVersion: 2 }), false);
  assert.equal(JSON.stringify(result).includes("example-only-secret-value"), false);
});

test("finding registry documents every code emitted by the scanner", async () => {
  const sources = await Promise.all(["scan.ts", "config.ts"].map((file) => readFile(path.join(process.cwd(), "src", file), "utf8")));
  const registry = await readFile(path.join(process.cwd(), "docs", "FINDINGS.md"), "utf8");
  const sourceCodes = sources.flatMap((source) => [...source.matchAll(/code:\s*"([A-Z][A-Z0-9_]+)"/g)].map((match) => match[1]));
  const documentedCodes = [...registry.matchAll(/^\| `([A-Z][A-Z0-9_]+)` \|/gm)].map((match) => match[1]);
  const documentedSeverities = Object.fromEntries(
    [...registry.matchAll(/^\| `([A-Z][A-Z0-9_]+)` \| (error|warning|info) \|/gm)].map((match) => [match[1], match[2]]),
  );

  assert.deepEqual([...new Set(documentedCodes)].sort(), [...new Set([...sourceCodes, ...Object.keys(FINDING_SEVERITY_BY_CODE)])].sort());
  assert.deepEqual(documentedSeverities, FINDING_SEVERITY_BY_CODE);
  for (const [code, severity] of Object.entries(FINDING_SEVERITY_BY_CODE)) {
    if (isSuppressibleFindingCode(code)) assert.notEqual(severity, "error", `${code} must not suppress an error`);
  }
  assert.equal(isSuppressibleFindingCode("NODE_PINS_CONFLICT"), false);
  assert.equal(isSuppressibleFindingCode("FINDING_SUPPRESSION_APPLIED"), false);
  assert.equal(documentedCodes.length, new Set(documentedCodes).size);
});

test("supported configuration guide lists every root-level file the scanner reads", async () => {
  const documentation = await readFile(path.join(process.cwd(), "docs", "SUPPORTED_CONFIGS.md"), "utf8");
  const supportedFiles = [
    ".repoready.toml",
    "package.json",
    ".nvmrc",
    ".node-version",
    ".tool-versions",
    "package-lock.json",
    "npm-shrinkwrap.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    "bun.lock",
    "bun.lockb",
    ".python-version",
    "pyproject.toml",
    "requirements.txt",
    ".env.example",
    "compose.yaml",
    "compose.yml",
    "docker-compose.yaml",
    "docker-compose.yml",
  ];

  for (const file of supportedFiles) assert.ok(documentation.includes(`\`${file}\``), `missing documentation for ${file}`);
  assert.ok(documentation.includes("`.github/workflows`"), "missing documentation for the GitHub workflow directory");
});

test("compares GitHub Actions runtime matrix versions with project pins and ranges", async () => {
  const workflow = [
    "jobs:",
    "  test:",
    "    strategy:",
    "      matrix:",
    "        node: [24.0.0]",
    "        python: ['3.14.0']",
    "    steps:",
    "      - uses: actions/setup-node@v4",
    "        with:",
    '          node-version: "${{ matrix.node }}"',
    "      - uses: actions/setup-python@v5",
    "        with:",
    '          python-version: "${{ matrix.python }}"',
  ].join("\n");
  const root = await makeWorkspace({
    ".nvmrc": "22.14.0\n",
    "package.json": JSON.stringify({ engines: { node: ">=22.14.0 <24.0.0" } }),
    ".python-version": "3.12.2\n",
    "pyproject.toml": "[project]\nrequires-python = '>=3.11,<3.13'\n",
    ".github/workflows/ci.yml": workflow,
  });

  const result = await scanWorkspace({ root, environmentNames: [] });
  const mismatches = result.findings.filter((finding) => finding.code === "CI_RUNTIME_VERSION_MISMATCH");
  assert.equal(mismatches.length, 2);
  assert.ok(mismatches.every((finding) => finding.file === ".github/workflows/ci.yml" && finding.line !== undefined));
  assert.ok(mismatches.some((finding) => finding.evidence.includes(".nvmrc: 22.14.0")));
  assert.ok(mismatches.some((finding) => finding.evidence.includes(".python-version: 3.12.2")));
  for (const finding of mismatches) {
    const line = workflow.split("\n")[finding.line - 1] ?? "";
    assert.match(line, /(?:node|python)-version:/);
  }
});

test("accepts matching CI matrices and workflows that reuse project version files", async () => {
  const root = await makeWorkspace({
    ".nvmrc": "24.12.0\n",
    ".python-version": "3.12.4\n",
    ".github/workflows/ci.yaml": [
      "jobs:", "  test:", "    strategy:", "      matrix:", "        node: [22, 24, 26]", "        python: ['3.11', '3.12']",
      "    steps:", "      - uses: actions/setup-node@v4", "        with:", '          node-version: "${{ matrix.node }}"',
      "      - uses: actions/setup-python@v5", "        with:", '          python-version: "${{ matrix.python }}"',
    ].join("\n"),
    ".github/workflows/pages.yml": [
      "jobs:", "  build:", "    steps:", "      - uses: actions/setup-node@v4", "        with:", "          node-version-file: .nvmrc",
      "      - uses: actions/setup-python@v5", "        with:", "          python-version-file: .python-version",
    ].join("\n"),
  });

  const result = await scanWorkspace({ root, environmentNames: [] });
  assert.equal(result.findings.some((finding) => finding.code === "CI_RUNTIME_VERSION_MISMATCH"), false);
  assert.equal(result.findings.some((finding) => finding.code === "CI_RUNTIME_VERSION_NOT_EVALUATED"), false);
});

test("reports dynamic CI runtime expressions without echoing the expression", async () => {
  const root = await makeWorkspace({
    ".nvmrc": "24\n",
    ".github/workflows/ci.yml": [
      "jobs:", "  test:", "    steps:", "      - uses: actions/setup-node@v4", "        with:",
      '          node-version: "${{ secrets.PRIVATE_RUNTIME_VERSION }}"',
    ].join("\n"),
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  const finding = result.findings.find((item) => item.code === "CI_RUNTIME_VERSION_NOT_EVALUATED");
  assert.equal(finding?.file, ".github/workflows/ci.yml");
  assert.equal(finding?.line, 6);
  assert.equal(JSON.stringify(result).includes("PRIVATE_RUNTIME_VERSION"), false);
});

test("keeps a known CI mismatch visible alongside a dynamic runtime declaration", async () => {
  const root = await makeWorkspace({
    ".nvmrc": "24\n",
    ".github/workflows/ci.yml": [
      "jobs:", "  test:", "    steps:", "      - uses: actions/setup-node@v4", "        with:", "          node-version: 22",
      "      - uses: actions/setup-node@v4", "        with:", '          node-version: "${{ secrets.PRIVATE_RUNTIME_VERSION }}"',
    ].join("\n"),
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  assert.ok(result.findings.some((item) => item.code === "CI_RUNTIME_VERSION_MISMATCH"));
  assert.ok(result.findings.some((item) => item.code === "CI_RUNTIME_VERSION_NOT_EVALUATED"));
  assert.equal(JSON.stringify(result).includes("PRIVATE_RUNTIME_VERSION"), false);
});

test("compares common GitHub Actions semver ranges with exact project runtime pins", async () => {
  const aligned = await makeWorkspace({
    ".nvmrc": "24.14.0\n",
    ".python-version": "3.12.5\n",
    ".github/workflows/ci.yml": [
      "jobs:", "  test:", "    steps:", "      - uses: actions/setup-node@v4", "        with:", "          node-version: '>=24 <25'",
      "      - uses: actions/setup-python@v5", "        with:", "          python-version: '>=3.11 <3.15'",
    ].join("\n"),
  });
  const alignedResult = await scanWorkspace({ root: aligned, environmentNames: [] });
  assert.equal(alignedResult.findings.some((item) => item.code === "CI_RUNTIME_VERSION_MISMATCH"), false);
  assert.equal(alignedResult.findings.some((item) => item.code === "CI_RUNTIME_VERSION_NOT_EVALUATED"), false);

  const mismatched = await makeWorkspace({
    ".nvmrc": "24.14.0\n",
    ".python-version": "3.12.5\n",
    ".github/workflows/ci.yml": [
      "jobs:", "  test:", "    steps:", "      - uses: actions/setup-node@v4", "        with:", "          node-version: '22.x'",
      "      - uses: actions/setup-python@v5", "        with:", "          python-version: '3.11.x'",
    ].join("\n"),
  });
  const mismatchedResult = await scanWorkspace({ root: mismatched, environmentNames: [] });
  assert.equal(mismatchedResult.findings.filter((item) => item.code === "CI_RUNTIME_VERSION_MISMATCH").length, 2);
});

test("leaves moving GitHub Actions aliases unevaluated", async () => {
  const root = await makeWorkspace({
    ".nvmrc": "24\n",
    ".github/workflows/ci.yml": [
      "jobs:", "  test:", "    steps:", "      - uses: actions/setup-node@v4", "        with:", "          node-version: 'lts/*'",
    ].join("\n"),
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  assert.ok(result.findings.some((item) => item.code === "CI_RUNTIME_VERSION_NOT_EVALUATED"));
  assert.equal(result.findings.some((item) => item.code === "CI_RUNTIME_VERSION_MISMATCH"), false);
});

test("preserves decimal precision in unquoted YAML runtime versions", async () => {
  const root = await makeWorkspace({
    ".nvmrc": "24.10.3\n",
    ".python-version": "3.10.8\n",
    ".github/workflows/ci.yml": [
      "jobs:", "  test:", "    steps:", "      - uses: actions/setup-node@v4", "        with:", "          node-version: 24.10",
      "      - uses: actions/setup-python@v5", "        with:", "          python-version: 3.10",
    ].join("\n"),
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  assert.equal(result.findings.some((item) => item.code === "CI_RUNTIME_VERSION_MISMATCH"), false);
});

test("reports a missing local pin and understands setup-python's shared default file", async () => {
  const root = await makeWorkspace({
    ".python-version": "3.12.2\n",
    ".github/workflows/ci.yml": [
      "jobs:", "  test:", "    steps:", "      - uses: actions/setup-node@v4", "        with:", "          node-version: 24",
      "      - uses: actions/setup-python@v5",
    ].join("\n"),
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  const missing = result.findings.find((finding) => finding.code === "CI_RUNTIME_PROJECT_PIN_MISSING");
  assert.equal(missing?.file, ".github/workflows/ci.yml");
  assert.ok(missing?.detail.includes("Node.js"));
  assert.equal(result.findings.some((finding) => finding.code === "CI_RUNTIME_VERSION_NOT_EVALUATED"), false);
});

test("does not guess matrix results when include or exclude transforms are present", async () => {
  const root = await makeWorkspace({
    ".nvmrc": "24\n",
    ".github/workflows/ci.yml": [
      "jobs:", "  test:", "    strategy:", "      matrix:", "        node: [22]", "        include:", "          - node: 24",
      "    steps:", "      - uses: actions/setup-node@v4", "        with:", '          node-version: "${{ matrix.node }}"',
    ].join("\n"),
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  assert.equal(result.findings.some((finding) => finding.code === "CI_RUNTIME_VERSION_MISMATCH"), false);
  assert.ok(result.findings.some((finding) => finding.code === "CI_RUNTIME_VERSION_NOT_EVALUATED"));
});

test("reports malformed workflow YAML without copying its contents", async () => {
  const root = await makeWorkspace({
    ".github/workflows/broken.yml": "jobs: [\n  CREDENTIAL_VALUE_DO_NOT_REPORT\n",
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  assert.ok(result.findings.some((finding) => finding.code === "CI_WORKFLOW_INVALID"));
  assert.equal(JSON.stringify(result).includes("CREDENTIAL_VALUE_DO_NOT_REPORT"), false);
});

test("does not follow a symlinked GitHub workflows directory", async () => {
  const root = await makeWorkspace({ ".nvmrc": "24\n" });
  const outside = await mkdtemp(path.join(os.tmpdir(), "repoready-workflow-outside-"));
  temporaryRoots.add(outside);
  await mkdir(path.join(outside, "workflows"), { recursive: true });
  await writeFile(path.join(outside, "workflows", "ci.yml"), "PRIVATE_WORKFLOW_MARKER\n", "utf8");
  await mkdir(path.join(root, ".github"), { recursive: true });
  await symlink(path.join(outside, "workflows"), path.join(root, ".github", "workflows"), "dir");

  const result = await scanWorkspace({ root, environmentNames: [] });
  assert.equal(JSON.stringify(result).includes("PRIVATE_WORKFLOW_MARKER"), false);
  assert.equal(result.findings.some((finding) => finding.code.startsWith("CI_")), false);
});

test("bounds GitHub workflow count and file reads", async () => {
  const tooMany = await makeWorkspace({});
  const workflows = path.join(tooMany, ".github", "workflows");
  await mkdir(workflows, { recursive: true });
  for (let index = 0; index < 26; index += 1) await writeFile(path.join(workflows, `workflow-${index}.yml`), "jobs: {}\n", "utf8");
  const countResult = await scanWorkspace({ root: tooMany, environmentNames: [] });
  assert.ok(countResult.findings.some((finding) => finding.code === "CI_WORKFLOW_COUNT_LIMIT"));

  const oversized = await makeWorkspace({});
  const oversizedWorkflows = path.join(oversized, ".github", "workflows");
  await mkdir(oversizedWorkflows, { recursive: true });
  await writeFile(path.join(oversizedWorkflows, "large.yml"), "x".repeat(MAX_METADATA_FILE_BYTES + 1), "utf8");
  const sizeResult = await scanWorkspace({ root: oversized, environmentNames: [] });
  assert.ok(sizeResult.findings.some((finding) => finding.code === "SCAN_METADATA_TOO_LARGE" && finding.file === ".github/workflows/large.yml"));
});

test("applies required, optional, conditional, and ignored environment policy without exposing values", async () => {
  const root = await makeWorkspace({
    ".repoready.toml": "version = 1\n[environment]\nrequired = [\"DATABASE_URL\"]\noptional = [\"PORT\"]\nignore = [\"LEGACY_FLAG\"]\n",
    ".env.example": "DATABASE_URL=required-secret-value\nPORT=optional-secret-value\nLEGACY_FLAG=ignored-secret-value\nFEATURE_SWITCH=conditional-secret-value\n",
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  const required = result.findings.find((item) => item.code === "ENVIRONMENT_VARIABLE_REQUIRED");
  const missing = result.findings.filter((item) => item.code === "ENVIRONMENT_VARIABLE_NAME_MISSING");
  const report = JSON.stringify(result);

  assert.equal(required?.severity, "error");
  assert.ok(required?.evidence.includes("DATABASE_URL"));
  assert.equal(missing.length, 2);
  assert.ok(missing.some((item) => item.title.includes("Optional environment variable PORT")));
  assert.ok(missing.some((item) => item.title.includes("Conditional environment variable FEATURE_SWITCH")));
  assert.equal(report.includes("LEGACY_FLAG"), false);
  assert.equal(report.includes("secret-value"), false);
});

test("ships a RepoReady TOML example accepted by the scanner", async () => {
  const example = await readFile(path.join(process.cwd(), "examples", "repoready.toml"), "utf8");
  const root = await makeWorkspace({ ".repoready.toml": example });
  const result = await scanWorkspace({ root, environmentNames: [] });

  assert.equal(result.findings.some((item) => item.code === "REPOREADY_CONFIG_INVALID"), false);
  assert.ok(result.findings.some((item) => item.code === "ENVIRONMENT_VARIABLE_REQUIRED"));
});

test("ships a version 2 config example with an exact finding suppression", async () => {
  const example = await readFile(path.join(process.cwd(), "examples", "repoready-v2.toml"), "utf8");
  const root = await makeWorkspace({
    ".repoready.toml": example,
    ".nvmrc": "1.0.0\n",
    "package.json": JSON.stringify({ name: "config-v2-fixture" }),
  });
  const result = await scanWorkspace({ root, environmentNames: [] });

  assert.equal(result.findings.some((item) => item.code === "REPOREADY_CONFIG_INVALID"), false);
  assert.equal(result.findings.some((item) => item.code === "NODE_VERSION_MISMATCH"), false);
  assert.ok(result.findings.some((item) => item.code === "FINDING_SUPPRESSION_APPLIED"));
  assert.ok(result.findings.some((item) => item.code === "ENVIRONMENT_VARIABLE_REQUIRED"));
});

test("suppresses only the exact warning code and file and never prints the configured reason", async () => {
  const root = await makeWorkspace({
    ".repoready.toml": "version = 2\n[[suppressions]]\ncode = \"NODE_ENGINE_RANGE_MISMATCH\"\nfile = \"package.json\"\nreason = \"PRIVATE_SUPPRESSION_REASON\"\n",
    "package.json": JSON.stringify({ name: "suppression-fixture", engines: { node: "<1" } }),
    "compose.yaml": "services: {}\n",
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  const applied = result.findings.find((item) => item.code === "FINDING_SUPPRESSION_APPLIED");
  const report = JSON.stringify(result);

  assert.equal(result.findings.some((item) => item.code === "NODE_ENGINE_RANGE_MISMATCH"), false);
  assert.ok(result.findings.some((item) => item.code === "COMPOSE_SERVICES_EMPTY"));
  assert.equal(applied?.severity, "info");
  assert.ok(applied?.evidence.includes("NODE_ENGINE_RANGE_MISMATCH in package.json"));
  assert.equal(report.includes("PRIVATE_SUPPRESSION_REASON"), false);
});

test("rejects unknown, broad, duplicate, and empty-reason suppression rules", async () => {
  const invalidRules = [
    '[[suppressions]]\ncode = "UNKNOWN_FINDING"\nfile = "package.json"\nreason = "known issue"\n',
    '[[suppressions]]\ncode = "NODE_PINS_CONFLICT"\nfile = ".nvmrc"\nreason = "finding has no single source file"\n',
    '[[suppressions]]\ncode = "NODE_ENGINE_RANGE_MISMATCH"\nfile = "../package.json"\nreason = "known issue"\n',
    '[[suppressions]]\ncode = "NODE_ENGINE_RANGE_MISMATCH"\nfile = "package.json"\nreason = "  "\n',
    '[[suppressions]]\ncode = "NODE_ENGINE_RANGE_MISMATCH"\nfile = "package.json"\nreason = "first"\n[[suppressions]]\ncode = "NODE_ENGINE_RANGE_MISMATCH"\nfile = "package.json"\nreason = "duplicate"\n',
  ];

  for (const rules of invalidRules) {
    const root = await makeWorkspace({
      ".repoready.toml": `version = 2\n${rules}`,
      "package.json": JSON.stringify({ name: "invalid-suppression-fixture", engines: { node: "<1" } }),
    });
    const result = await scanWorkspace({ root, environmentNames: [] });

    assert.ok(result.findings.some((item) => item.code === "REPOREADY_CONFIG_INVALID"));
    assert.ok(result.findings.some((item) => item.code === "NODE_ENGINE_RANGE_MISMATCH" || item.code === "NODE_ENGINE_RANGE_INVALID"));
    assert.equal(result.findings.some((item) => item.code === "FINDING_SUPPRESSION_APPLIED"), false);
  }
});

test("rejects error-code suppression and keeps the original error visible", async () => {
  const root = await makeWorkspace({
    ".repoready.toml": "version = 2\n[[suppressions]]\ncode = \"NODE_ENGINE_RANGE_INVALID\"\nfile = \"package.json\"\nreason = \"must not suppress errors\"\n",
    "package.json": JSON.stringify({ name: "error-suppression-fixture", engines: { node: "not-a-range" } }),
  });
  const result = await scanWorkspace({ root, environmentNames: [] });

  assert.ok(result.findings.some((item) => item.code === "REPOREADY_CONFIG_INVALID"));
  assert.ok(result.findings.some((item) => item.code === "NODE_ENGINE_RANGE_INVALID" && item.severity === "error"));
  assert.equal(result.findings.some((item) => item.code === "FINDING_SUPPRESSION_APPLIED"), false);
});

test("checks configured environment names even without an env template", async () => {
  const root = await makeWorkspace({
    ".repoready.toml": "version = 1\n[environment]\nrequired = [\"API_TOKEN\"]\noptional = [\"TRACE_ID\"]\nignore = [\"OLD_SETTING\"]\n",
  });
  const result = await scanWorkspace({ root, environmentNames: ["API_TOKEN", "OLD_SETTING"] });

  assert.equal(result.findings.some((item) => item.code === "ENVIRONMENT_VARIABLE_REQUIRED"), false);
  assert.ok(result.findings.some((item) => item.code === "ENVIRONMENT_VARIABLE_NAME_MISSING" && item.title.includes("TRACE_ID")));
  assert.equal(result.findings.some((item) => JSON.stringify(item).includes("OLD_SETTING")), false);
});

test("matches environment variable names case-insensitively on Windows", { skip: process.platform !== "win32" }, async () => {
  const root = await makeWorkspace({
    ".env.example": "repoready_test_case=sample\n",
    ".repoready.toml": "version = 1\n[environment]\nrequired = [\"repoready_test_case\"]\n",
  });
  const result = await scanWorkspace({ root, environmentNames: ["REPOREADY_TEST_CASE"] });

  assert.equal(result.findings.some((item) => item.code === "ENVIRONMENT_VARIABLE_NAME_MISSING"), false);

  const optionalRoot = await makeWorkspace({
    ".env.example": "REPOREADY_TEST_CASE=sample\n",
    ".repoready.toml": "version = 1\n[environment]\noptional = [\"repoready_test_case\"]\n",
  });
  const optionalResult = await scanWorkspace({ root: optionalRoot, environmentNames: [] });
  const optionalFindings = optionalResult.findings.filter((item) => item.code === "ENVIRONMENT_VARIABLE_NAME_MISSING");

  assert.equal(optionalFindings.length, 1);
  assert.ok(optionalFindings[0]?.title.includes("Optional environment variable repoready_test_case"));
});

test("matches environment variable names case-sensitively on macOS and Linux", { skip: process.platform === "win32" }, async () => {
  const root = await makeWorkspace({
    ".repoready.toml": "version = 1\n[environment]\nrequired = [\"REPOREADY_CASE_TEST\"]\n",
  });
  const result = await scanWorkspace({ root, environmentNames: ["repoready_case_test"] });

  assert.ok(result.findings.some((item) => item.code === "ENVIRONMENT_VARIABLE_REQUIRED"));
});

test("compatible partial version pins do not produce false conflicts", async () => {
  const root = await makeWorkspace({
    ".nvmrc": "24\n",
    ".node-version": "24.12.1\n",
    ".python-version": "3.12\n",
    ".tool-versions": "nodejs 24.12.1 24.11.0\npython 3.12.4 3.11.8\n",
  });
  const result = await scanWorkspace({ root, environmentNames: [] });

  assert.equal(result.findings.some((item) => item.code === "NODE_PINS_CONFLICT"), false);
  assert.equal(result.findings.some((item) => item.code === "PYTHON_METADATA_CONFLICT"), false);
});

test("reports incompatible Node and Python pins with the tool-version source line", async () => {
  const root = await makeWorkspace({
    ".nvmrc": "20.11.1\n",
    ".python-version": "3.11.8\n",
    ".tool-versions": "nodejs 22.4.0\npython 3.12.1\n",
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  const nodeConflict = result.findings.find((item) => item.code === "NODE_PINS_CONFLICT");
  const pythonConflict = result.findings.find((item) => item.code === "PYTHON_METADATA_CONFLICT");

  assert.ok(nodeConflict);
  assert.match(nodeConflict.evidence, /\.tool-versions:1: 22\.4\.0/);
  assert.ok(pythonConflict);
  assert.match(pythonConflict.evidence, /\.tool-versions:2: 3\.12\.1/);
});

test("discovers CI Python and preserves version-source file paths across platforms", { skip: process.env.REPOREADY_CI_PYTHON !== "1" }, async () => {
  const fixturesRoot = path.join(process.cwd(), "test", "fixtures");
  const clean = await scanWorkspace({ root: path.join(fixturesRoot, "python-clean"), environmentNames: [] });
  const result = await scanWorkspace({ root: path.join(fixturesRoot, "python-runtime-mismatch"), environmentNames: [] });
  const discovered = result.findings.find((item) => item.code === "PYTHON_INTERPRETERS_DETECTED");
  const pinMismatches = result.findings.filter((item) => item.code === "PYTHON_VERSION_MISMATCH");
  const requirementMismatches = result.findings.filter((item) => item.code === "PYTHON_REQUIREMENT_MISMATCH");

  assert.equal(clean.findings.some((item) => item.severity === "warning" || item.severity === "error"), false);
  assert.ok(clean.findings.some((item) => item.code === "PYTHON_INTERPRETERS_DETECTED"));
  assert.ok(discovered);
  assert.match(discovered.evidence, /Python \d+\.\d+/);
  assert.ok(pinMismatches.length > 0);
  assert.ok(pinMismatches.every((item) => item.file === ".python-version"));
  assert.ok(requirementMismatches.length > 0);
  assert.ok(requirementMismatches.every((item) => item.file === "pyproject.toml"));
  assert.equal(result.findings.some((item) => item.code === "PYTHON_NOT_FOUND"), false);
});

test("does not follow a symlinked metadata file outside the workspace", { skip: process.platform === "win32" }, async () => {
  const root = await makeWorkspace({});
  const outside = await makeWorkspace({
    "package.json": JSON.stringify({ name: "outside-workspace", engines: { node: "<1" } }),
  });
  await symlink(path.join(outside, "package.json"), path.join(root, "package.json"), "file");
  const result = await scanWorkspace({ root, environmentNames: [] });

  assert.ok(result.findings.some((item) => item.code === "NO_SUPPORTED_PROJECT_FOUND"));
  assert.equal(result.findings.some((item) => item.code === "NODE_ENGINE_RANGE_MISMATCH"), false);
  assert.equal(JSON.stringify(result).includes("outside-workspace"), false);
});

test("rejects invalid environment policy and continues with conditional defaults", async () => {
  const root = await makeWorkspace({
    ".repoready.toml": "version = 1\n[environment]\nrequired = [\"PRIVATE_NAME\"]\noptional = [\"PRIVATE_NAME\"]\n",
    ".env.example": "CONDITIONAL_NAME=private-template-value\n",
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  const report = JSON.stringify(result);

  assert.ok(result.findings.some((item) => item.code === "REPOREADY_CONFIG_INVALID" && item.severity === "error"));
  assert.ok(result.findings.some((item) => item.code === "ENVIRONMENT_VARIABLE_NAME_MISSING" && item.title.includes("CONDITIONAL_NAME")));
  assert.equal(report.includes("PRIVATE_NAME"), false);
  assert.equal(report.includes("private-template-value"), false);
});

test("required environment policy fails the default CLI while optional policy stays non-blocking", async () => {
  const requiredName = `REPOREADY_REQUIRED_${process.pid}_${Date.now()}`;
  const optionalName = `REPOREADY_OPTIONAL_${process.pid}_${Date.now()}`;
  const requiredRoot = await makeWorkspace({
    ".repoready.toml": `version = 1\n[environment]\nrequired = [\"${requiredName}\"]\n`,
  });
  const optionalRoot = await makeWorkspace({
    ".repoready.toml": `version = 1\n[environment]\noptional = [\"${optionalName}\"]\n`,
  });
  const cliPath = path.join(process.cwd(), "dist", "cli.js");
  const requiredRun = spawnSync(process.execPath, [cliPath, "scan", "--root", requiredRoot, "--format", "json"], { encoding: "utf8" });
  const optionalRun = spawnSync(process.execPath, [cliPath, "scan", "--root", optionalRoot, "--format", "json"], { encoding: "utf8" });

  assert.equal(requiredRun.status, 1, requiredRun.stderr);
  assert.equal(optionalRun.status, 0, optionalRun.stderr);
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

test("evaluates Python requirements with PEP 440 compatible and wildcard specifiers", () => {
  assert.equal(evaluatePythonRequirement("3.10.8", "~=3.10.0"), true);
  assert.equal(evaluatePythonRequirement("3.11.0", "~=3.10.0"), false);
  assert.equal(evaluatePythonRequirement("3.12.2", ">=3.10,!=3.11.*"), true);
  assert.equal(evaluatePythonRequirement("3.11.7", ">=3.10,!=3.11.*"), false);
});

test("leaves invalid Python requirement syntax unevaluated", () => {
  assert.equal(evaluatePythonRequirement("3.12.0", ">>3.10"), undefined);
});

test("reads requires-python from the project table and reports conflicting metadata", async () => {
  const root = await makeWorkspace({
    ".python-version": "0.0.0\n",
    "pyproject.toml": "[tool.example]\nrequires-python = '<99'\n\n[project]\nrequires-python = '>=1.0'\n",
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  assert.ok(result.findings.some((item) => item.code === "PYTHON_METADATA_CONFLICT"));
  assert.equal(result.findings.some((item) => item.code === "PYTHON_REQUIREMENT_NOT_EVALUATED"), false);
});

test("reports each Python command independently when commands resolve to different versions", { skip: process.platform === "win32" }, async () => {
  const root = await makeWorkspace({ ".python-version": "3.11.0\n" });
  const bin = path.join(root, "fake-bin");
  await mkdir(bin);
  for (const [name, version] of [["python3", "3.11.0"], ["python", "3.10.0"]]) {
    const executable = path.join(bin, name);
    await writeFile(executable, `#!/bin/sh\nprintf 'Python ${version}\\n'\n`, "utf8");
    await chmod(executable, 0o755);
  }

  const originalPath = process.env.PATH;
  try {
    process.env.PATH = bin;
    const result = await scanWorkspace({ root, environmentNames: [] });
    const discovery = result.findings.find((item) => item.code === "PYTHON_INTERPRETERS_DETECTED");
    assert.equal(discovery?.evidence, "python3: Python 3.11.0; python: Python 3.10.0");
    assert.ok(result.findings.some((item) => item.code === "PYTHON_INTERPRETERS_DIFFER"));
    const mismatches = result.findings.filter((item) => item.code === "PYTHON_VERSION_MISMATCH");
    assert.equal(mismatches.length, 1);
    assert.match(mismatches[0]?.evidence ?? "", /python: Python 3\.10\.0/);
  } finally {
    if (originalPath === undefined) delete process.env.PATH;
    else process.env.PATH = originalPath;
  }
});

test("reports malformed pyproject TOML without exposing parser snippets", async () => {
  const root = await makeWorkspace({
    "pyproject.toml": "[project\nrequires-python = 'SECRET_FRAGMENT'\n",
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  const report = JSON.stringify(result);
  assert.ok(result.findings.some((item) => item.code === "PYTHON_PYPROJECT_INVALID"));
  assert.equal(report.includes("SECRET_FRAGMENT"), false);
});

test("MCP exposes structured read-only scan tools and rejects paths outside its workspace", async () => {
  const root = await makeWorkspace({
    "package.json": JSON.stringify({ name: "mcp-fixture", engines: { node: "<1" } }),
    ".nvmrc": "PRIVATE_MCP_PIN_SECRET\n",
    "empty/.keep": "",
  });
  const outside = await makeWorkspace({ "package.json": JSON.stringify({ name: "outside" }) });
  const clientTransport = new StdioClientTransport({
    command: process.execPath,
    args: [path.join(process.cwd(), "dist", "cli.js"), "mcp", "--root", root],
    cwd: process.cwd(),
    stderr: "pipe",
  });
  const client = new Client({ name: "repoready-test", version: "1.0.0" });
  let connected = false;

  try {
    await client.connect(clientTransport);
    connected = true;
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((tool) => tool.name).sort(), ["get_finding_details", "scan_workspace"]);
    assert.ok(tools.every((tool) => tool.annotations?.readOnlyHint === true));

    const scan = await client.callTool({ name: "scan_workspace", arguments: { root: "." } });
    assert.equal(scan.isError, undefined);
    assert.equal(scan.structuredContent.root, ".");
    assert.ok(scan.structuredContent.findings.some((item) => item.code === "NODE_ENGINE_RANGE_MISMATCH"));
    assert.equal(JSON.stringify(scan.structuredContent).includes("PRIVATE_MCP_PIN_SECRET"), false);

    const emptyScan = await client.callTool({ name: "scan_workspace", arguments: { root: "empty" } });
    assert.equal(emptyScan.isError, undefined);
    assert.equal(emptyScan.structuredContent.root, "empty");
    assert.ok(emptyScan.structuredContent.findings.some((item) => item.code === "NO_SUPPORTED_PROJECT_FOUND"));
    assert.equal(JSON.stringify(emptyScan.structuredContent).includes(root), false);

    const details = await client.callTool({
      name: "get_finding_details",
      arguments: { root: ".", code: "NODE_ENGINE_RANGE_MISMATCH" },
    });
    assert.equal(details.isError, undefined);
    assert.equal(details.structuredContent.findings.length, 1);
    assert.equal(details.structuredContent.findings[0].code, "NODE_ENGINE_RANGE_MISMATCH");

    const traversal = await client.callTool({ name: "scan_workspace", arguments: { root: "../outside" } });
    assert.equal(traversal.isError, true);
    const absolutePath = await client.callTool({ name: "scan_workspace", arguments: { root: outside } });
    assert.equal(absolutePath.isError, true);

    if (process.platform !== "win32") {
      const escapeLink = path.join(root, "outside-link");
      await symlink(outside, escapeLink, "dir");
      const symlinkEscape = await client.callTool({ name: "scan_workspace", arguments: { root: "outside-link" } });
      assert.equal(symlinkEscape.isError, true);
    }
  } finally {
    if (connected) await client.close();
    else await clientTransport.close();
  }
});

test("writes a GitHub summary and escapes annotation control characters", async () => {
  const root = await makeWorkspace({});
  const summaryPath = path.join(root, "summary.md");
  const output = [];
  const originalWrite = process.stdout.write;
  const originalSummaryPath = process.env.GITHUB_STEP_SUMMARY;
  process.stdout.write = (chunk) => {
    output.push(String(chunk));
    return true;
  };
  process.env.GITHUB_STEP_SUMMARY = summaryPath;

  try {
    await writeGitHubReport({
      schemaVersion: 1,
      root: ".",
      scannedAt: "2026-12-02T00:00:00.000Z",
      detectedProjects: [],
      findings: [{
        code: "TEST_WARNING",
        severity: "warning",
        title: "Configuration warning",
        detail: "A warning\n::error file=forged::injected",
        evidence: "config evidence",
        recommendation: "Review the config",
        file: "config:name,part.yml",
        line: 2,
      }],
      summary: { error: 0, warning: 1, info: 0 },
    });

    assert.equal(output.join(""), "::warning file=config%3Aname%2Cpart.yml,line=2,title=TEST_WARNING::Configuration warning: A warning%0A::error file=forged::injected\n");
    const summary = await readFile(summaryPath, "utf8");
    assert.match(summary, /## RepoReady environment scan/);
    assert.match(summary, /TEST_WARNING/);
  } finally {
    process.stdout.write = originalWrite;
    if (originalSummaryPath === undefined) delete process.env.GITHUB_STEP_SUMMARY;
    else process.env.GITHUB_STEP_SUMMARY = originalSummaryPath;
  }
});

test("example GitHub workflow uses pull_request and read-only permissions", async () => {
  const workflowPath = path.join(process.cwd(), "examples", "github-actions", "repoready.yml");
  const source = await readFile(workflowPath, "utf8");
  const workflow = parseYaml(source);
  assert.ok(workflow.on.pull_request !== undefined);
  assert.deepEqual(workflow.permissions, { contents: "read" });
  assert.match(workflow.jobs.repoready.steps.at(-1).run, /--format github/);
  assert.doesNotMatch(source, /pull_request_target|secrets\./);
  const actionSteps = workflow.jobs.repoready.steps.filter((step) => step.uses);
  assert.ok(actionSteps.every((step) => /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+@[0-9a-f]{40}$/.test(step.uses)));
  const checkout = actionSteps.find((step) => step.uses.startsWith("actions/checkout@"));
  assert.equal(checkout?.with?.["persist-credentials"], false);
});

test("CI acceptance matrix installs Python 3.12 on every supported operating system", async () => {
  const workflowText = await readFile(path.join(process.cwd(), ".github", "workflows", "ci.yml"), "utf8");
  const workflow = parseYaml(workflowText);
  const build = workflow.jobs.build;
  const steps = build.steps;
  const pythonSetup = steps.find((step) => step.uses?.startsWith("actions/setup-python@"));
  const testStep = steps.find((step) => step.run === "npm test");

  assert.deepEqual(build.strategy.matrix.os, ["ubuntu-latest", "macos-latest", "windows-latest"]);
  assert.deepEqual(build.strategy.matrix.node, [22, 24, 26]);
  assert.match(pythonSetup?.uses ?? "", /^actions\/setup-python@[0-9a-f]{40}$/);
  assert.equal(pythonSetup?.with?.["python-version"], "3.12");
  assert.equal(testStep?.env?.REPOREADY_CI_PYTHON, "1");
});

test("Pages deployment waits for the site artifact upload job", async () => {
  const workflowText = await readFile(path.join(process.cwd(), ".github", "workflows", "pages.yml"), "utf8");
  const workflow = parseYaml(workflowText);

  assert.equal(workflow.jobs.build.steps.some((step) => step.uses?.startsWith("actions/upload-pages-artifact@")), true);
  assert.deepEqual(workflow.jobs.deploy.needs, "build");
  assert.equal(workflow.jobs.deploy.steps.some((step) => step.uses?.startsWith("actions/deploy-pages@")), true);
});

test("pins repository workflows to full GitHub Action SHAs with Dependabot updates enabled", async () => {
  const workflowFiles = ["ci.yml", "pages.yml", "publish.yml"];
  for (const file of workflowFiles) {
    const workflow = parseYaml(await readFile(path.join(process.cwd(), ".github", "workflows", file), "utf8"));
    for (const job of Object.values(workflow.jobs)) {
      for (const step of job.steps ?? []) {
        if (step.uses) assert.match(step.uses, /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+@[0-9a-f]{40}$/, file + " action is not SHA-pinned");
      }
    }
  }
  const dependabot = parseYaml(await readFile(path.join(process.cwd(), ".github", "dependabot.yml"), "utf8"));
  assert.ok(dependabot.updates.some((update) => update["package-ecosystem"] === "github-actions"));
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

test("bounds supported metadata reads and reports oversized files without echoing contents", async () => {
  const exactPrefix = '{"name":"within-limit"}';
  const exactRoot = await makeWorkspace({
    "package.json": exactPrefix + " ".repeat(MAX_METADATA_FILE_BYTES - Buffer.byteLength(exactPrefix)),
  });
  const exactResult = await scanWorkspace({ root: exactRoot, environmentNames: [] });
  assert.equal(exactResult.findings.some((item) => item.code === "SCAN_METADATA_TOO_LARGE"), false);

  const oversized = (prefix) => prefix + "x".repeat(MAX_METADATA_FILE_BYTES + 1 - Buffer.byteLength(prefix));
  const root = await makeWorkspace({
    ".repoready.toml": oversized("# PRIVATE_OVERSIZED_CONTENT\n"),
    "package.json": oversized('{"name":"PRIVATE_OVERSIZED_CONTENT"} '),
    ".nvmrc": oversized("PRIVATE_OVERSIZED_CONTENT\n"),
    ".node-version": oversized("PRIVATE_OVERSIZED_CONTENT\n"),
    ".tool-versions": oversized("nodejs 22\nPRIVATE_OVERSIZED_CONTENT\n"),
    ".python-version": oversized("PRIVATE_OVERSIZED_CONTENT\n"),
    "pyproject.toml": oversized('[project]\nname = "PRIVATE_OVERSIZED_CONTENT"\n'),
    "requirements.txt": oversized("PRIVATE_OVERSIZED_CONTENT\n"),
    ".env.example": oversized("PRIVATE_OVERSIZED_SECRET=PRIVATE_OVERSIZED_CONTENT\n"),
    "compose.yaml": oversized("services:\n  web:\n    image: PRIVATE_OVERSIZED_CONTENT\n# "),
    "compose.yml": oversized("services:\n  web:\n    image: PRIVATE_OVERSIZED_CONTENT\n# "),
    "docker-compose.yaml": oversized("services:\n  web:\n    image: PRIVATE_OVERSIZED_CONTENT\n# "),
    "docker-compose.yml": oversized("services:\n  web:\n    image: PRIVATE_OVERSIZED_CONTENT\n# "),
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  const largeFindings = result.findings.filter((item) => item.code === "SCAN_METADATA_TOO_LARGE");
  assert.equal(largeFindings.length, 13);
  assert.deepEqual(largeFindings.map((item) => item.file), [
    ".env.example",
    ".node-version",
    ".nvmrc",
    ".python-version",
    ".repoready.toml",
    ".tool-versions",
    "compose.yaml",
    "compose.yml",
    "docker-compose.yaml",
    "docker-compose.yml",
    "package.json",
    "pyproject.toml",
    "requirements.txt",
  ]);
  assert.ok(largeFindings.every((item) => item.severity === "warning" && item.detail.includes(String(MAX_METADATA_FILE_BYTES))));
  const reports = [JSON.stringify(result), renderText(result), renderMarkdown(result)];
  for (const report of reports) assert.equal(report.includes("PRIVATE_OVERSIZED_CONTENT"), false);
  assert.equal(JSON.stringify(result).includes("PRIVATE_OVERSIZED_SECRET"), false);
  assert.equal(result.findings.some((item) => item.code === "NO_SUPPORTED_PROJECT_FOUND"), false);
});

test("parses Compose files without running containers and suppresses parser snippets", async () => {
  const validRoot = await makeWorkspace({
    "compose.yaml": "services:\n  web:\n    image: example/web\n    command: [\"node\", \"-e\", \"require('node:fs').writeFileSync('compose-command-ran', 'yes')\"]\n",
  });
  const validResult = await scanWorkspace({ root: validRoot, environmentNames: [] });
  assert.ok(validResult.findings.some((item) => item.code === "COMPOSE_CONFIG_PARSED"));
  await assert.rejects(access(path.join(validRoot, "compose-command-ran")));

  const invalidServicesRoot = await makeWorkspace({
    "compose.yaml": "services: [not-a-mapping]\n",
  });
  const invalidServicesResult = await scanWorkspace({ root: invalidServicesRoot, environmentNames: [] });
  assert.ok(invalidServicesResult.findings.some((item) => item.code === "COMPOSE_SERVICES_MISSING"));

  const invalidRoot = await makeWorkspace({
    "compose.yaml": "services:\n  web: [secret-parser-fragment\n",
  });
  const invalidResult = await scanWorkspace({ root: invalidRoot, environmentNames: [] });
  const report = JSON.stringify(invalidResult);
  assert.ok(invalidResult.findings.some((item) => item.code === "COMPOSE_YAML_INVALID"));
  assert.equal(report.includes("secret-parser-fragment"), false);
});

test("rejects invalid Compose service field shapes without echoing configuration values", async () => {
  const root = await makeWorkspace({
    "compose.yaml": "services:\n  PRIVATE_SERVICE_NAME:\n    image: [PRIVATE_IMAGE_VALUE]\n    env_file: 17\n    volumes: not-a-list\n",
  });
  const result = await scanWorkspace({ root, environmentNames: [] });
  const finding = result.findings.find((item) => item.code === "COMPOSE_SERVICE_INVALID");
  const report = JSON.stringify(result);
  assert.equal(finding?.severity, "error");
  assert.equal(report.includes("PRIVATE_SERVICE_NAME"), false);
  assert.equal(report.includes("PRIVATE_IMAGE_VALUE"), false);
  assert.equal(report.includes("not-a-list"), false);
});

test("checks required Compose env files and relative bind sources without reading values", async () => {
  const root = await makeWorkspace({
    "compose.yaml": [
      "services:",
      "  web:",
      "    image: example/web",
      "    command: [\"echo\", \"never-run\"]",
      "    env_file:",
      "      - ./.env",
      "      - ./PRIVATE_MISSING_ENV_FILE",
      "      - path: ./PRIVATE_OPTIONAL_ENV_FILE",
      "        required: false",
      "    volumes:",
      "      - ./PRIVATE_MISSING_BIND_PATH:/data",
      "      - ./present-data:/existing",
      "      - shared-data:/shared",
      "      - type: bind",
      "        source: ./PRIVATE_MISSING_LONG_BIND_PATH",
      "        target: /config",
      "volumes:",
      "  shared-data: {}",
      "",
    ].join("\n"),
    ".env": "PRIVATE_ENV_FILE_CONTENT=never-report-this\n",
    "present-data/.keep": "present\n",
  });

  const result = await scanWorkspace({ root, environmentNames: [] });
  const envFinding = result.findings.find((item) => item.code === "COMPOSE_ENV_FILE_MISSING");
  const bindFinding = result.findings.find((item) => item.code === "COMPOSE_BIND_PATH_MISSING");
  const report = JSON.stringify(result);
  assert.equal(envFinding?.severity, "error");
  assert.match(envFinding?.detail ?? "", /1 required/);
  assert.equal(bindFinding?.severity, "warning");
  assert.match(bindFinding?.detail ?? "", /2 in-workspace/);
  for (const privateValue of [
    "PRIVATE_MISSING_ENV_FILE",
    "PRIVATE_OPTIONAL_ENV_FILE",
    "PRIVATE_MISSING_BIND_PATH",
    "PRIVATE_MISSING_LONG_BIND_PATH",
    "never-report-this",
  ]) assert.equal(report.includes(privateValue), false);
});

test("does not follow symlinked Compose references or inspect paths outside the workspace", { skip: process.platform === "win32" }, async () => {
  const externalRoot = await mkdtemp(path.join(os.tmpdir(), "repoready-compose-external-"));
  temporaryRoots.add(externalRoot);
  await writeFile(path.join(externalRoot, "secret.env"), "PRIVATE_EXTERNAL_VALUE=never-read\n", "utf8");
  const root = await makeWorkspace({
    "compose.yaml": "services:\n  web:\n    image: example/web\n    env_file: ./linked/secret.env\n",
  });
  await symlink(externalRoot, path.join(root, "linked"), "dir");

  assert.equal(await inspectWorkspacePath(root, "linked/secret.env", "file"), "unavailable");
  assert.equal(await inspectWorkspacePath(root, "../outside.env", "file"), "unavailable");
  const result = await scanWorkspace({ root, environmentNames: [] });
  assert.equal(result.findings.some((item) => item.code === "COMPOSE_ENV_FILE_MISSING"), false);
  assert.equal(JSON.stringify(result).includes("PRIVATE_EXTERNAL_VALUE"), false);
});

test("demo workspace exercises the documented checks and its public sample stays redacted", async () => {
  const root = path.join(process.cwd(), "examples", "demo-workspace");
  const result = await scanWorkspace({ root, environmentNames: [] });
  const codes = new Set(result.findings.map((item) => item.code));
  for (const code of [
    "NODE_MULTIPLE_LOCKFILES",
    "NODE_PACKAGE_MANAGER_MISMATCH",
    "NODE_VERSION_MISMATCH",
    "CI_RUNTIME_VERSION_MISMATCH",
    "COMPOSE_ENV_FILE_MISSING",
    "COMPOSE_BIND_PATH_MISSING",
    "COMPOSE_CONFIG_PARSED",
  ]) assert.ok(codes.has(code), `demo workspace is missing ${code}`);
  assert.ok(result.findings.some((item) => item.code === "NODE_VERSION_MISMATCH" && item.file === ".tool-versions" && item.line === 1));
  assert.equal(result.findings.filter((item) => item.code === "CI_RUNTIME_VERSION_MISMATCH").length, 2);
  assert.equal(JSON.stringify(result).includes("demo-only-value-not-a-secret"), false);

  const sample = JSON.parse(await readFile(path.join(process.cwd(), "site", "demo-report.json"), "utf8"));
  const landingPage = await readFile(path.join(process.cwd(), "site", "index.html"), "utf8");
  const packageManifest = JSON.parse(await readFile(path.join(process.cwd(), "package.json"), "utf8"));
  const schema = JSON.parse(await readFile(path.join(process.cwd(), "schemas", "scan-result.v1.schema.json"), "utf8"));
  const validateSample = new Ajv({ allErrors: true }).compile(schema);
  assert.ok(sample.findings.some((item) => item.code === "COMPOSE_ENV_FILE_MISSING"));
  assert.ok(sample.findings.some((item) => item.code === "COMPOSE_BIND_PATH_MISSING"));
  assert.equal(JSON.stringify(sample).includes("demo-only-value-not-a-secret"), false);
  assert.equal(Object.values(sample.summary).reduce((total, count) => total + count, 0), sample.findings.length);
  assert.equal(validateSample(sample), true, new Ajv().errorsText(validateSample.errors));
  assert.ok(landingPage.includes("releases/tag/0.6.0"));
  assert.ok(sample.findings.some((item) => item.code === "NODE_VERSION_MISMATCH" && item.file === ".tool-versions" && item.line === 1));
  assert.equal(sample.findings.filter((item) => item.code === "CI_RUNTIME_VERSION_MISMATCH").length, 2);
  assert.ok(landingPage.includes("1 MiB metadata-read cap"));
  assert.ok(packageManifest.files.includes("docs/DEMO_WALKTHROUGH.md"));
  assert.ok(packageManifest.files.includes("docs/VALIDATION_PLAN.md"));
  assert.ok(packageManifest.files.includes("docs/TROUBLESHOOTING.md"));
  assert.ok(packageManifest.files.includes("examples/demo-workspace"));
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
