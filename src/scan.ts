import { spawnSync } from "node:child_process";
import { readdir } from "node:fs/promises";
import path from "node:path";
import {
  satisfies as pythonVersionSatisfies,
  valid as validPythonVersion,
  validRange as validPythonRange,
} from "@renovatebot/pep440";
import semver from "semver";
import { parse as parseToml } from "smol-toml";
import { parse as parseYaml } from "yaml";
import { parseWorkflowRuntimeDeclarations } from "./github-actions.js";
import type { RuntimeName, WorkflowRuntimeDeclaration } from "./github-actions.js";
import { environmentNameKey, readRepoReadyConfig } from "./config.js";
import type { EnvironmentPolicy, FindingSuppression } from "./config.js";
import { inspectWorkspacePath, MAX_METADATA_FILE_BYTES, readRegularTextFile, regularFileExists } from "./files.js";
import type { Finding, ScanOptions, ScanResult, Severity } from "./types.js";

const supportedPackageManagers = new Set(["npm", "pnpm", "yarn", "bun"]);
const MAX_GITHUB_WORKFLOW_FILES = 25;

interface VersionParts {
  major: number;
  minor?: number;
  patch?: number;
  raw: string;
}

interface ToolVersionPin {
  version?: string;
  line: number;
}

function parseToolVersionPins(text: string, supportedTools: ReadonlySet<string>): ToolVersionPin[] {
  const pins: ToolVersionPin[] = [];
  const seenTools = new Set<string>();
  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const content = (lines[index] ?? "").split("#", 1)[0]?.trim() ?? "";
    if (!content) continue;
    const [tool, version] = content.split(/\s+/);
    if (!tool || !supportedTools.has(tool) || seenTools.has(tool)) continue;
    seenTools.add(tool);
    pins.push({ ...(version ? { version } : {}), line: index + 1 });
  }
  return pins;
}

function versionParts(value: string): VersionParts | undefined {
  const normalized = value.trim();
  if (normalized.length === 0 || normalized.length > 64) return undefined;
  const match = normalized.match(/^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?$/);
  if (!match) return undefined;
  const major = Number(match[1]);
  const minor = match[2] === undefined ? undefined : Number(match[2]);
  const patch = match[3] === undefined ? undefined : Number(match[3]);
  if ([major, minor, patch].some((part) => part !== undefined && (!Number.isSafeInteger(part) || part === Number.MAX_SAFE_INTEGER))) return undefined;
  return {
    major,
    ...(minor === undefined ? {} : { minor }),
    ...(patch === undefined ? {} : { patch }),
    raw: normalized,
  };
}

function matchesPinnedVersion(actual: string, expected: VersionParts): boolean {
  const current = versionParts(actual);
  if (!current || current.major !== expected.major) return false;
  if (expected.minor !== undefined && current.minor !== expected.minor) return false;
  return expected.patch === undefined || current.patch === expected.patch;
}

function versionPinsConflict(left: VersionParts, right: VersionParts): boolean {
  return left.major !== right.major ||
    (left.minor !== undefined && right.minor !== undefined && left.minor !== right.minor) ||
    (left.patch !== undefined && right.patch !== undefined && left.patch !== right.patch);
}

export function evaluatePythonRequirement(version: string, requirement: string): boolean | undefined {
  if (!validPythonRange(requirement)) return undefined;
  try {
    return pythonVersionSatisfies(version, requirement);
  } catch {
    return undefined;
  }
}

function pushFinding(findings: Finding[], finding: Finding): void {
  findings.push(finding);
}

function applyFindingSuppressions(findings: Finding[], suppressions: FindingSuppression[]): Finding[] {
  if (suppressions.length === 0) return findings;

  const retained: Finding[] = [];
  const suppressed: Finding[] = [];
  for (const finding of findings) {
    const matched = finding.severity !== "error" && suppressions.some(
      (rule) => rule.code === finding.code && rule.file === finding.file,
    );
    if (matched) suppressed.push(finding);
    else retained.push(finding);
  }

  if (suppressed.length > 0) {
    const targets = [...new Set(suppressed.map((finding) => `${finding.code} in ${finding.file}`))];
    retained.push({
      code: "FINDING_SUPPRESSION_APPLIED",
      severity: "info",
      title: `Suppressed ${suppressed.length} finding${suppressed.length === 1 ? "" : "s"} by project policy`,
      detail: "RepoReady omitted matching warning or informational findings under .repoready.toml. Suppression reasons are kept in the config file and are not copied into reports.",
      evidence: targets.join("; "),
      recommendation: "Review the exact code-and-file suppression rules periodically and remove any that no longer apply.",
      file: ".repoready.toml",
    });
  }

  return retained;
}

function summarize(findings: Finding[]): Record<Severity, number> {
  return findings.reduce<Record<Severity, number>>(
    (counts, finding) => {
      counts[finding.severity] += 1;
      return counts;
    },
    { error: 0, warning: 0, info: 0 },
  );
}

interface RuntimePolicyPin {
  file: string;
  version: VersionParts;
}

interface RuntimePolicy {
  declared: boolean;
  unsupported: boolean;
  pins: RuntimePolicyPin[];
  range?: string;
  rangeFile?: string;
}

type RuntimePolicies = Record<RuntimeName, RuntimePolicy>;

function newRuntimePolicy(): RuntimePolicy {
  return { declared: false, unsupported: false, pins: [] };
}

async function loadRuntimePolicies(
  root: string,
  nodeToolPins: ToolVersionPin[],
  pythonToolPins: ToolVersionPin[],
  oversizedFiles: Set<string>,
): Promise<RuntimePolicies> {
  const node = newRuntimePolicy();
  const python = newRuntimePolicy();

  for (const [runtime, files, policy] of [
    ["node", [".nvmrc", ".node-version"], node],
    ["python", [".python-version"], python],
  ] as const) {
    for (const file of files) {
      const text = await readRegularTextFile(root, file, () => oversizedFiles.add(file));
      if (text === undefined) continue;
      policy.declared = true;
      const version = versionParts(text.split(/\r?\n/, 1)[0]?.trim() ?? "");
      if (version) policy.pins.push({ file, version });
      else policy.unsupported = true;
    }
    if (runtime === "node" && [".nvmrc", ".node-version"].some((file) => oversizedFiles.has(file))) {
      policy.declared = true;
      policy.unsupported = true;
    }
    if (runtime === "python" && oversizedFiles.has(".python-version")) {
      policy.declared = true;
      policy.unsupported = true;
    }
  }

  for (const [pins, policy] of [[nodeToolPins, node], [pythonToolPins, python]] as const) {
    for (const pin of pins) {
      policy.declared = true;
      const version = pin.version === undefined ? undefined : versionParts(pin.version);
      if (version) policy.pins.push({ file: ".tool-versions", version });
      else policy.unsupported = true;
    }
  }
  if (oversizedFiles.has(".tool-versions")) {
    node.declared = true;
    node.unsupported = true;
    python.declared = true;
    python.unsupported = true;
  }

  const packageText = await readRegularTextFile(root, "package.json", () => oversizedFiles.add("package.json"));
  if (packageText !== undefined) {
    try {
      const packageData: unknown = JSON.parse(packageText);
      if (isComposeRecord(packageData) && isComposeRecord(packageData.engines) && typeof packageData.engines.node === "string") {
        node.declared = true;
        const range = semver.validRange(packageData.engines.node);
        if (range) {
          node.range = range;
          node.rangeFile = "package.json";
        } else node.unsupported = true;
      }
    } catch {
      node.unsupported = true;
    }
  }
  if (oversizedFiles.has("package.json")) {
    node.declared = true;
    node.unsupported = true;
  }

  const pyprojectText = await readRegularTextFile(root, "pyproject.toml", () => oversizedFiles.add("pyproject.toml"));
  if (pyprojectText !== undefined) {
    try {
      const pyproject = parseToml(pyprojectText) as { project?: { "requires-python"?: unknown } };
      const requirement = pyproject.project?.["requires-python"];
      if (typeof requirement === "string") {
        python.declared = true;
        if (validPythonRange(requirement)) {
          python.range = requirement;
          python.rangeFile = "pyproject.toml";
        } else python.unsupported = true;
      }
    } catch {
      python.unsupported = true;
    }
  }
  if (oversizedFiles.has("pyproject.toml")) {
    python.declared = true;
    python.unsupported = true;
  }

  return { node, python };
}

async function readGitHubWorkflowDeclarations(
  root: string,
  findings: Finding[],
  projects: Set<string>,
  oversizedFiles: Set<string>,
): Promise<WorkflowRuntimeDeclaration[]> {
  const workflowDirectory = ".github/workflows";
  if (await inspectWorkspacePath(root, workflowDirectory, "file-or-directory") !== "directory") return [];

  let entries;
  try {
    entries = await readdir(path.join(root, workflowDirectory), { withFileTypes: true });
  } catch {
    return [];
  }
  if (await inspectWorkspacePath(root, workflowDirectory, "file-or-directory") !== "directory") return [];

  const files = entries
    .filter((entry) => entry.isFile() && /\.(?:yml|yaml)$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort();
  if (files.length > 0) projects.add("GitHub Actions");
  if (files.length > MAX_GITHUB_WORKFLOW_FILES) {
    pushFinding(findings, {
      code: "CI_WORKFLOW_COUNT_LIMIT",
      severity: "warning",
      title: "Too many GitHub workflow files to inspect",
      detail: `RepoReady inspects at most ${MAX_GITHUB_WORKFLOW_FILES} workflow files in one scan; runtime parity was skipped for this directory.`,
      evidence: `${workflowDirectory}: file-count limit exceeded`,
      recommendation: "Reduce or organize the workflow files, then rerun RepoReady. No workflow was executed.",
      file: workflowDirectory,
    });
    return [];
  }

  const declarations: WorkflowRuntimeDeclaration[] = [];
  for (const name of files) {
    const file = `${workflowDirectory}/${name}`;
    if (await inspectWorkspacePath(root, file, "file") !== "file") continue;
    const text = await readRegularTextFile(root, file, () => oversizedFiles.add(file));
    if (text === undefined) continue;
    const parsed = parseWorkflowRuntimeDeclarations(text, file);
    if (parsed.invalid) {
      pushFinding(findings, {
        code: "CI_WORKFLOW_INVALID",
        severity: "warning",
        title: "GitHub Actions workflow could not be inspected",
        detail: "RepoReady could not safely parse this workflow, so it did not infer CI runtime versions from it.",
        evidence: `${file}: workflow YAML is invalid or has an unsupported document shape`,
        recommendation: "Correct the workflow YAML and rerun RepoReady. The workflow was not executed.",
        file,
      });
      continue;
    }
    declarations.push(...parsed.declarations);
  }
  return declarations;
}

function nodeRequestRange(version: string): string | undefined {
  const normalized = version.trim();
  const parts = versionParts(normalized);
  if (parts) {
    if (parts.patch !== undefined) return `${parts.major}.${parts.minor ?? 0}.${parts.patch}`;
    if (parts.minor !== undefined) return `>=${parts.major}.${parts.minor}.0 <${parts.major}.${parts.minor + 1}.0`;
    return `>=${parts.major}.0.0 <${parts.major + 1}.0.0`;
  }
  if (normalized === "*") return undefined;
  return semver.validRange(normalized) ?? undefined;
}

function nodeRangeCompatibility(version: string, requirement: string): boolean | undefined {
  const request = nodeRequestRange(version);
  const supported = semver.validRange(requirement);
  if (!request || !supported) return undefined;
  try {
    if (!semver.intersects(request, supported)) return false;
    return semver.subset(request, supported);
  } catch {
    return undefined;
  }
}

function pythonRangeCompatibility(version: string, requirement: string): boolean | undefined {
  const requestPrecision = version.split(".").length;
  const requirementPrecision = Math.max(
    1,
    ...[...requirement.matchAll(/\d+(?:\.\d+)*/g)].map((match) => match[0].split(".").length),
  );
  if (requestPrecision < requirementPrecision) return undefined;
  return evaluatePythonRequirement(version, requirement);
}

function pythonWorkflowRange(version: string): string | undefined {
  const normalized = version.trim();
  const parts = versionParts(normalized);
  if (parts) {
    if (parts.patch !== undefined) return `==${parts.major}.${parts.minor ?? 0}.${parts.patch}`;
    if (parts.minor !== undefined) return `==${parts.major}.${parts.minor}.*`;
    return `==${parts.major}.*`;
  }

  const wildcard = normalized.match(/^(\d+)(?:\.(\d+))?\.x$/i);
  if (wildcard) return wildcard[2] === undefined ? `==${wildcard[1]}.*` : `==${wildcard[1]}.${wildcard[2]}.*`;

  const operators = "(?:>=|<=|==|!=|~=|>|<)";
  const versionToken = "\\d+(?:\\.\\d+){0,2}";
  const specifier = new RegExp(`^${operators}\\s*${versionToken}(?:\\s*,?\\s*${operators}\\s*${versionToken})*$`);
  if (!specifier.test(normalized)) return undefined;
  const pep440Range = normalized
    .replace(/(>=|<=|==|!=|~=|>|<)\s+(?=\d)/g, "$1")
    .replace(/\s*,\s*/g, ",")
    .replace(/\s+(?=(?:>=|<=|==|!=|~=|>|<))/g, ",");
  return validPythonRange(pep440Range) ? pep440Range : undefined;
}

function pythonPinMatchesWorkflowRange(pin: VersionParts, request: string): boolean | undefined {
  const range = pythonWorkflowRange(request);
  if (pin.patch === undefined) {
    const wildcard = request.trim().match(/^(\d+(?:\.\d+)?)\.x$/i);
    const requestedPrefix = wildcard?.[1] === undefined ? undefined : versionParts(wildcard[1]);
    return requestedPrefix === undefined ? undefined : !versionPinsConflict(pin, requestedPrefix);
  }
  return range === undefined ? undefined : evaluatePythonRequirement(pin.raw, range);
}

function sharedVersionFile(runtime: RuntimeName, file: string): string | undefined {
  const normalized = file.startsWith("./") ? file.slice(2) : file;
  if (runtime === "node" && [".nvmrc", ".node-version", ".tool-versions", "package.json"].includes(normalized)) return normalized;
  if (runtime === "python" && [".python-version", ".tool-versions", "pyproject.toml"].includes(normalized)) return normalized;
  return undefined;
}

function addCiUnevaluatedFinding(findings: Finding[], declaration: WorkflowRuntimeDeclaration, reason: string): void {
  pushFinding(findings, {
    code: "CI_RUNTIME_VERSION_NOT_EVALUATED",
    severity: "info",
    title: `Cannot fully compare the CI ${declaration.runtime === "node" ? "Node.js" : "Python"} version`,
    detail: `RepoReady found a CI runtime declaration, but ${reason}. It did not evaluate expressions or workflow code.`,
    evidence: `${declaration.file} line ${declaration.line}: CI runtime declaration needs manual review`,
    recommendation: "Use a numeric version or a simple matrix axis, or make CI and the project reference the same supported version file.",
    file: declaration.file,
    line: declaration.line,
  });
}

async function detectGitHubActionsRuntimeParity(
  root: string,
  findings: Finding[],
  projects: Set<string>,
  oversizedFiles: Set<string>,
  nodeToolPins: ToolVersionPin[],
  pythonToolPins: ToolVersionPin[],
): Promise<void> {
  const declarations = await readGitHubWorkflowDeclarations(root, findings, projects, oversizedFiles);
  if (declarations.length === 0) return;

  const policies = await loadRuntimePolicies(root, nodeToolPins, pythonToolPins, oversizedFiles);
  const groups = new Map<string, WorkflowRuntimeDeclaration[]>();
  for (const declaration of declarations) {
    const key = `${declaration.file}\0${declaration.runtime}`;
    const group = groups.get(key) ?? [];
    group.push(declaration);
    groups.set(key, group);
  }

  for (const group of groups.values()) {
    const first = group[0];
    if (!first) continue;
    const policy = policies[first.runtime];
    const versions: Array<{ value: string; declaration: WorkflowRuntimeDeclaration }> = [];
    let unresolved = false;
    let sharedRange = false;

    for (const declaration of group) {
      if (declaration.unresolved) {
        unresolved = true;
        addCiUnevaluatedFinding(findings, declaration, "its version is dynamic, missing, or uses unsupported syntax");
      }
      for (const value of declaration.versions) {
        const requestRange = first.runtime === "node" ? nodeRequestRange(value) : pythonWorkflowRange(value);
        if (requestRange !== undefined) versions.push({ value, declaration });
        else {
          unresolved = true;
          addCiUnevaluatedFinding(findings, declaration, "its version is an alias, expression, or version range RepoReady cannot compare safely");
        }
      }

      if (declaration.versionFile !== undefined) {
        const localFile = sharedVersionFile(declaration.runtime, declaration.versionFile);
        const localPins = localFile ? policy.pins.filter((pin) => pin.file === localFile) : [];
        if (localPins.length > 0) {
          for (const pin of localPins) versions.push({ value: pin.version.raw, declaration });
        } else if (localFile !== undefined && policy.rangeFile === localFile && policy.range !== undefined) {
          sharedRange = true;
        } else {
          unresolved = true;
          addCiUnevaluatedFinding(findings, declaration, "its version file is outside the supported project pin files");
        }
      }
    }

    if (!policy.declared) {
      const source = group.find((declaration) => versions.some((version) => version.declaration === declaration)) ?? first;
      pushFinding(findings, {
        code: "CI_RUNTIME_PROJECT_PIN_MISSING",
        severity: "info",
        title: `CI selects ${source.runtime === "node" ? "Node.js" : "Python"} without a project version pin`,
        detail: `GitHub Actions configures ${source.runtime === "node" ? "Node.js" : "Python"}, but the project has no supported root-level pin or version range to compare with local development.`,
        evidence: `${source.file} line ${source.line}: CI runtime is configured`,
        recommendation: source.runtime === "node"
          ? "Add a supported Node.js pin such as .nvmrc or .node-version, or declare engines.node in package.json."
          : "Add .python-version, a Python entry in .tool-versions, or project.requires-python in pyproject.toml.",
        file: source.file,
        line: source.line,
      });
      continue;
    }

    if (policy.pins.length === 0 && policy.range === undefined) {
      if (!unresolved && versions.length > 0) {
        for (const declaration of group) addCiUnevaluatedFinding(findings, declaration, "the project version declaration is not supported as a numeric pin or range");
      }
      continue;
    }

    const firstPin = policy.pins[0];
    const localPinsConflict = firstPin !== undefined && policy.pins.some((pin) => versionPinsConflict(firstPin.version, pin.version));
    let mismatchDeclaration: WorkflowRuntimeDeclaration | undefined;

    if (!localPinsConflict && policy.pins.length > 0 && versions.length > 0) {
      let pinMatches = false;
      let pinComparisonUnevaluated = false;
      for (const { value, declaration } of versions) {
        const ciVersion = versionParts(value);
        const comparisons = policy.pins.map((pin) => {
          if (first.runtime === "node") {
            const ciRange = nodeRequestRange(value);
            const pinRange = nodeRequestRange(pin.version.raw);
            if (!ciRange || !pinRange) return undefined;
            try {
              return semver.intersects(ciRange, pinRange);
            } catch {
              return undefined;
            }
          }
          if (ciVersion !== undefined) return !versionPinsConflict(ciVersion, pin.version);
          return pythonPinMatchesWorkflowRange(pin.version, value);
        });
        if (comparisons.every((comparison) => comparison === true)) pinMatches = true;
        else if (comparisons.some((comparison) => comparison === undefined)) {
          pinComparisonUnevaluated = true;
          addCiUnevaluatedFinding(findings, declaration, "the workflow version range cannot be compared safely with a partial project pin");
        }
      }
      if (!pinMatches && !pinComparisonUnevaluated) mismatchDeclaration = versions[0]?.declaration;
    }

    if (policy.range !== undefined && versions.length > 0) {
      for (const { value, declaration } of versions) {
        const result = first.runtime === "node"
          ? nodeRangeCompatibility(value, policy.range)
          : versionParts(value) === undefined ? undefined : pythonRangeCompatibility(value, policy.range);
        if (result === false) mismatchDeclaration = declaration;
        else if (result === undefined) {
          unresolved = true;
          addCiUnevaluatedFinding(findings, declaration, "the requested version is less specific than the project range");
        }
      }
    }

    if (mismatchDeclaration) {
      const localEvidence = policy.pins.length > 0
        ? policy.pins.map((pin) => `${pin.file}: ${pin.version.raw}`).join(", ")
        : `${policy.rangeFile ?? "project metadata"}: supported version range`;
      const ciEvidence = versions.map(({ value }) => value).join(", ");
      pushFinding(findings, {
        code: "CI_RUNTIME_VERSION_MISMATCH",
        severity: "warning",
        title: `GitHub Actions ${first.runtime === "node" ? "Node.js" : "Python"} version does not match project requirements`,
        detail: `The CI runtime declaration in ${mismatchDeclaration.file} conflicts with a supported project pin or range.`,
        evidence: `CI versions: ${ciEvidence}; project: ${localEvidence}`,
        recommendation: "Align the CI version input with the project pin/range, or deliberately widen the project requirement if the CI matrix is intentional.",
        file: mismatchDeclaration.file,
        line: mismatchDeclaration.line,
      });
    } else if (versions.length === 0 && !sharedRange && !unresolved && policy.unsupported) {
      addCiUnevaluatedFinding(findings, first, "the project version declaration is unsupported");
    }
  }
}

async function detectNodeProject(
  root: string,
  findings: Finding[],
  projects: Set<string>,
  oversizedFiles: Set<string>,
  toolPins: ToolVersionPin[],
): Promise<void> {
  const packageText = await readRegularTextFile(root, "package.json", () => oversizedFiles.add("package.json"));
  const packageManagerFiles = ["package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock", "bun.lockb"];
  const presentLocks: string[] = [];
  for (const file of packageManagerFiles) if (await regularFileExists(root, file)) presentLocks.push(file);

  if (packageText === undefined && presentLocks.length === 0 && toolPins.length === 0 && !oversizedFiles.has("package.json")) return;
  projects.add("Node.js");

  let packageData: { engines?: { node?: unknown }; packageManager?: unknown } = {};
  if (packageText !== undefined) {
    try {
      packageData = JSON.parse(packageText) as typeof packageData;
    } catch {
      pushFinding(findings, {
        code: "NODE_PACKAGE_JSON_INVALID",
        severity: "error",
        title: "package.json is not valid JSON",
        detail: "RepoReady found package.json but could not parse it.",
        evidence: "package.json contains a JSON syntax error.",
        recommendation: "Correct the JSON syntax, then run the scan again.",
        file: "package.json",
      });
      return;
    }
  }

  if (presentLocks.length > 1) {
    pushFinding(findings, {
      code: "NODE_MULTIPLE_LOCKFILES",
      severity: "warning",
      title: "Multiple Node.js lockfiles are present",
      detail: "More than one package-manager lockfile can make local installs differ between developers and CI.",
      evidence: presentLocks.join(", "),
      recommendation: "Choose the package manager used by the project and remove stale lockfiles.",
    });
  }

  const declaredPackageManager = typeof packageData.packageManager === "string"
    ? packageData.packageManager.split("@")[0]
    : undefined;
  const packageManager = declaredPackageManager && supportedPackageManagers.has(declaredPackageManager)
    ? declaredPackageManager
    : undefined;
  const lockManager = presentLocks[0] === "package-lock.json" || presentLocks[0] === "npm-shrinkwrap.json"
    ? "npm"
    : presentLocks[0] === "pnpm-lock.yaml"
      ? "pnpm"
      : presentLocks[0] === "yarn.lock"
        ? "yarn"
        : presentLocks[0]?.startsWith("bun.lock")
          ? "bun"
          : undefined;

  if (packageManager && lockManager && packageManager !== lockManager) {
    pushFinding(findings, {
      code: "NODE_PACKAGE_MANAGER_MISMATCH",
      severity: "warning",
      title: "packageManager does not match the detected lockfile",
      detail: `package.json declares ${packageManager}, while the detected lockfile belongs to ${lockManager}.`,
      evidence: `package.json: packageManager=${packageManager}; lockfile: ${presentLocks[0]}`,
      recommendation: "Keep the packageManager field and lockfile aligned, then use the selected package manager consistently in local development and CI.",
      file: "package.json",
    });
  }

  const nodePins: Array<{ file: string; version: VersionParts; line?: number }> = [];
  for (const file of [".nvmrc", ".node-version"]) {
    const text = await readRegularTextFile(root, file, () => oversizedFiles.add(file));
    if (text === undefined) continue;
    const firstLine = text.split(/\r?\n/, 1)[0]?.trim() ?? "";
    const parsed = versionParts(firstLine);
    if (parsed) nodePins.push({ file, version: parsed });
    else if (firstLine) {
      pushFinding(findings, {
        code: "NODE_PIN_NOT_EXACT",
        severity: "info",
        title: `Cannot compare the Node.js version in ${file}`,
        detail: "This pin uses a moving alias or a range that RepoReady does not evaluate yet.",
        evidence: file + ": pin is not in a numeric version format RepoReady can compare.",
        recommendation: "Keep using your version manager; for an exact comparison, use a fixed version or rely on the package.json engine range.",
        file,
        line: 1,
      });
    }
  }

  for (const pin of toolPins) {
    const parsed = pin.version === undefined ? undefined : versionParts(pin.version);
    if (parsed) nodePins.push({ file: ".tool-versions", version: parsed, line: pin.line });
    else {
      pushFinding(findings, {
        code: "NODE_PIN_NOT_EXACT",
        severity: "info",
        title: "Cannot compare the Node.js version in .tool-versions",
        detail: "The first entry is missing a version or uses an alias or selector RepoReady does not evaluate.",
        evidence: `.tool-versions line ${pin.line}: Node.js version request is not an exact numeric version RepoReady can compare.`,
        recommendation: "Keep using your version manager; for an exact comparison, use a fixed version or rely on the package.json engine range.",
        file: ".tool-versions",
        line: pin.line,
      });
    }
  }

  const engineNode = packageData.engines?.node;
  if (typeof engineNode === "string") {
    const range = semver.validRange(engineNode);
    if (!engineNode.trim() || range === null) {
      pushFinding(findings, {
        code: "NODE_ENGINE_RANGE_INVALID",
        severity: "error",
        title: "package.json has an invalid Node.js engine range",
        detail: "RepoReady could not parse engines.node as a valid semantic-version range.",
        evidence: "package.json: engines.node is not a valid semantic-version range.",
        recommendation: "Correct the engines.node range using valid npm semver syntax, then rerun RepoReady.",
        file: "package.json",
      });
    } else if (!semver.satisfies(process.versions.node, range)) {
      pushFinding(findings, {
        code: "NODE_ENGINE_RANGE_MISMATCH",
        severity: "warning",
        title: "Installed Node.js is outside the supported engine range",
        detail: "This CLI is running on Node.js " + process.versions.node + "; the declared package engine range does not include it.",
        evidence: "package.json: engines.node range; current runtime: " + process.versions.node,
        recommendation: "Switch to a Node.js version allowed by the package engine range, then rerun RepoReady.",
        file: "package.json",
      });
    }
  }

  if (nodePins.length > 1) {
    const first = nodePins[0];
    if (first && nodePins.some((pin) => versionPinsConflict(first.version, pin.version))) {
      pushFinding(findings, {
        code: "NODE_PINS_CONFLICT",
        severity: "warning",
        title: "Node.js version declarations conflict",
        detail: "The repository declares incompatible Node.js version requirements.",
        evidence: nodePins.map((pin) => `${pin.file}${pin.line === undefined ? "" : `:${pin.line}`}: ${pin.version.raw}`).join("; "),
        recommendation: "Choose one version policy and align the runtime pin and package metadata.",
      });
    }
  }

  const currentNode = process.versions.node;
  for (const pin of nodePins) {
    if (matchesPinnedVersion(currentNode, pin.version)) continue;
    pushFinding(findings, {
      code: "NODE_VERSION_MISMATCH",
      severity: "warning",
      title: "Installed Node.js does not match the repository pin",
      detail: `This CLI is running on Node.js ${currentNode}; the repository expects ${pin.version.raw}.`,
      evidence: `${pin.file}${pin.line === undefined ? "" : `:${pin.line}`}: ${pin.version.raw}; current runtime: ${currentNode}`,
      recommendation: "Switch to the repository’s declared Node.js version, then rerun RepoReady.",
      file: pin.file,
      ...(pin.line === undefined ? {} : { line: pin.line }),
    });
  }
}

interface PythonInterpreter {
  source: string;
  version: string;
}

function probePython(): PythonInterpreter[] {
  const candidates = process.platform === "win32"
    ? [
      { source: "py -3", command: "py", args: ["-3", "--version"] },
      { source: "python", command: "python", args: ["--version"] },
      { source: "python3", command: "python3", args: ["--version"] },
    ]
    : [
      { source: "python3", command: "python3", args: ["--version"] },
      { source: "python", command: "python", args: ["--version"] },
    ];
  const probeEnvironment: NodeJS.ProcessEnv = {};
  for (const name of ["PATH", "SystemRoot", "WINDIR", "PATHEXT"]) {
    const value = process.env[name];
    if (value !== undefined) probeEnvironment[name] = value;
  }
  const found: PythonInterpreter[] = [];
  for (const candidate of candidates) {
    const result = spawnSync(candidate.command, candidate.args, {
      encoding: "utf8",
      timeout: 2_000,
      maxBuffer: 1_024,
      windowsHide: true,
      env: probeEnvironment,
    });
    if (result.error || result.status !== 0) continue;
    const output = `${result.stdout ?? ""} ${result.stderr ?? ""}`.trim();
    const match = output.match(/Python\s+(\d+(?:\.\d+){1,3}[a-zA-Z0-9.+-]*)/i);
    if (match?.[1] && validPythonVersion(match[1])) found.push({ source: candidate.source, version: match[1] });
  }
  return found;
}

async function detectPythonProject(
  root: string,
  findings: Finding[],
  projects: Set<string>,
  oversizedFiles: Set<string>,
  toolPins: ToolVersionPin[],
): Promise<void> {
  const versionText = await readRegularTextFile(root, ".python-version", () => oversizedFiles.add(".python-version"));
  const pyprojectText = await readRegularTextFile(root, "pyproject.toml", () => oversizedFiles.add("pyproject.toml"));
  const requirementsText = await readRegularTextFile(root, "requirements.txt", () => oversizedFiles.add("requirements.txt"));
  if (versionText === undefined && toolPins.length === 0 && pyprojectText === undefined && requirementsText === undefined &&
    ![".python-version", "pyproject.toml", "requirements.txt"].some((file) => oversizedFiles.has(file))) return;
  projects.add("Python");

  const expectedPins: Array<{ file: string; version: VersionParts; line?: number }> = [];
  if (versionText !== undefined) {
    const firstLine = versionText.split(/\r?\n/, 1)[0]?.trim() ?? "";
    const expected = versionParts(firstLine);
    if (expected) expectedPins.push({ file: ".python-version", version: expected, line: 1 });
    else if (firstLine) {
      pushFinding(findings, {
        code: "PYTHON_PIN_NOT_EXACT",
        severity: "info",
        title: "Cannot compare the Python version pin",
        detail: "This pin is not a simple exact version.",
        evidence: ".python-version does not contain a numeric version RepoReady can compare.",
        recommendation: "Use an exact version if the project requires a fixed interpreter, or rely on pyproject.toml’s supported-version range.",
        file: ".python-version",
        line: 1,
      });
    }
  }

  for (const pin of toolPins) {
    const expected = pin.version === undefined ? undefined : versionParts(pin.version);
    if (expected) expectedPins.push({ file: ".tool-versions", version: expected, line: pin.line });
    else {
      pushFinding(findings, {
        code: "PYTHON_PIN_NOT_EXACT",
        severity: "info",
        title: "Cannot compare the Python version in .tool-versions",
        detail: "The first entry is missing a version or uses an alias or selector RepoReady does not evaluate.",
        evidence: `.tool-versions line ${pin.line}: Python version request is not an exact numeric version RepoReady can compare.`,
        recommendation: "Use an exact version for direct comparison, or rely on pyproject.toml’s supported-version range.",
        file: ".tool-versions",
        line: pin.line,
      });
    }
  }

  let requirement: string | undefined;
  if (pyprojectText !== undefined) {
    try {
      const parsed = parseToml(pyprojectText) as { project?: { "requires-python"?: unknown } };
      const value = parsed.project?.["requires-python"];
      if (typeof value === "string") requirement = value;
    } catch {
      pushFinding(findings, {
        code: "PYTHON_PYPROJECT_INVALID",
        severity: "error",
        title: "pyproject.toml is not valid TOML",
        detail: "RepoReady could not parse the project metadata, so it cannot read requires-python reliably.",
        evidence: "pyproject.toml contains a TOML syntax error.",
        recommendation: "Correct the TOML syntax, then run the scan again.",
        file: "pyproject.toml",
      });
    }
  }

  const requirementValid = requirement === undefined ? undefined : evaluatePythonRequirement("0", requirement);
  if (requirement !== undefined && requirementValid === undefined) {
    pushFinding(findings, {
      code: "PYTHON_REQUIREMENT_NOT_EVALUATED",
      severity: "info",
      title: "Python requirement uses unsupported or invalid syntax",
      detail: "RepoReady could not interpret this requires-python specifier using PEP 440 rules.",
      evidence: "pyproject.toml contains a Python version requirement RepoReady cannot evaluate.",
      recommendation: "Review this requirement with the project’s Python packaging tools; RepoReady does not infer a mismatch.",
      file: "pyproject.toml",
    });
  }

  const firstPin = expectedPins[0];
  const conflictingPin = firstPin && expectedPins.find((pin) => versionPinsConflict(firstPin.version, pin.version));
  const pinOutsideRequirement = requirement !== undefined && requirementValid !== undefined &&
    expectedPins.some((pin) => evaluatePythonRequirement(pin.version.raw, requirement) === false);
  if (conflictingPin || pinOutsideRequirement) {
    pushFinding(findings, {
      code: "PYTHON_METADATA_CONFLICT",
      severity: "warning",
      title: conflictingPin ? "Python version declarations conflict" : "Python version pin conflicts with project metadata",
      detail: conflictingPin
        ? "The repository declares incompatible Python version requirements."
        : "A numeric Python pin conflicts with the supported-version range declared in pyproject.toml.",
      evidence: [
        ...expectedPins.map((pin) => `${pin.file}${pin.line === undefined ? "" : `:${pin.line}`}: ${pin.version.raw}`),
        ...(pinOutsideRequirement ? ["pyproject.toml: requires-python rejects a declared numeric pin"] : []),
      ].join("; "),
      recommendation: "Align the exact interpreter pin with the supported Python range and other version declarations.",
      ...(firstPin ? { file: firstPin.file, ...(firstPin.line === undefined ? {} : { line: firstPin.line }) } : {}),
    });
  }

  if (expectedPins.length === 0 && requirement === undefined) return;

  const interpreters = probePython();
  if (interpreters.length === 0) {
    pushFinding(findings, {
      code: "PYTHON_NOT_FOUND",
      severity: "warning",
      title: "No Python interpreter was found on PATH",
      detail: "This machine did not expose a Python interpreter through RepoReady’s fixed version probes.",
      evidence: "Python version metadata is present; probes tried: " + (process.platform === "win32" ? "py -3, python, python3" : "python3, python"),
      recommendation: "Install or activate an interpreter supported by the project, then rerun RepoReady.",
      ...(firstPin ? { file: firstPin.file, ...(firstPin.line === undefined ? {} : { line: firstPin.line }) } : requirement !== undefined ? { file: "pyproject.toml" } : {}),
    });
    return;
  }

  pushFinding(findings, {
    code: "PYTHON_INTERPRETERS_DETECTED",
    severity: "info",
    title: "Python interpreter probes completed",
    detail: "RepoReady checks each available command separately; it does not assume which command the project will use.",
    evidence: interpreters.map(({ source, version }) => `${source}: Python ${version}`).join("; "),
    recommendation: "Use the interpreter command that matches the project’s documented environment.",
  });

  const uniqueVersions = new Set(interpreters.map(({ version }) => version));
  if (uniqueVersions.size > 1) {
    pushFinding(findings, {
      code: "PYTHON_INTERPRETERS_DIFFER",
      severity: "info",
      title: "Python commands resolve to different versions",
      detail: "The available Python commands do not all select the same interpreter version.",
      evidence: interpreters.map(({ source, version }) => `${source}: Python ${version}`).join("; "),
      recommendation: "Choose the interpreter command used by this project explicitly, then rerun RepoReady.",
    });
  }

  for (const interpreter of interpreters) {
    for (const pin of expectedPins) {
      if (matchesPinnedVersion(interpreter.version, pin.version)) continue;
      pushFinding(findings, {
        code: "PYTHON_VERSION_MISMATCH",
        severity: "warning",
        title: "Python command does not match the repository pin",
        detail: `${interpreter.source} reports Python ${interpreter.version}; the repository expects ${pin.version.raw}.`,
        evidence: `${pin.file}${pin.line === undefined ? "" : `:${pin.line}`}: ${pin.version.raw}; ${interpreter.source}: Python ${interpreter.version}`,
        recommendation: "Use a Python command that resolves to the pinned version, then rerun RepoReady.",
        file: pin.file,
        ...(pin.line === undefined ? {} : { line: pin.line }),
      });
    }

    if (requirement !== undefined && requirementValid !== undefined) {
      const matchesRequirement = evaluatePythonRequirement(interpreter.version, requirement);
      if (matchesRequirement === false) {
        pushFinding(findings, {
          code: "PYTHON_REQUIREMENT_MISMATCH",
          severity: "warning",
          title: "Python command is outside the supported requirement",
          detail: interpreter.source + " reports Python " + interpreter.version + "; this version is outside the requirement declared in pyproject.toml.",
          evidence: "pyproject.toml declares a supported Python range; " + interpreter.source + " reports Python " + interpreter.version,
          recommendation: "Use an interpreter that satisfies requires-python, then rerun RepoReady.",
          file: "pyproject.toml",
        });
      }
    }
  }
}

async function detectEnvironmentExample(
  root: string,
  findings: Finding[],
  environmentNames: Set<string>,
  projects: Set<string>,
  policy: EnvironmentPolicy,
  oversizedFiles: Set<string>,
): Promise<void> {
  const relativePath = ".env.example";
  const text = await readRegularTextFile(root, relativePath, () => oversizedFiles.add(relativePath));
  if (text !== undefined || oversizedFiles.has(relativePath)) projects.add("Environment template");
  const entries = text?.split(/\r?\n/) ?? [];
  const names = new Map<string, { name: string; evidence: string; file: string; line?: number }>();
  for (let index = 0; index < entries.length; index += 1) {
    const line = entries[index]?.trim() ?? "";
    if (!line || line.startsWith("#")) continue;
    const candidate = line.startsWith("export ") ? line.slice(7).trim() : line;
    const match = candidate.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=/);
    const name = match?.[1];
    if (name) {
      const key = environmentNameKey(name);
      names.set(key, { name, evidence: `.env.example line ${index + 1}: ${name}=…`, file: relativePath, line: index + 1 });
    }
  }

  for (const name of [...policy.required.values(), ...policy.optional.values()]) {
    const key = environmentNameKey(name);
    if (!names.has(key)) names.set(key, { name, evidence: `.repoready.toml declares ${name}`, file: ".repoready.toml" });
  }

  for (const [key, source] of names) {
    if (environmentNames.has(key) || policy.ignored.has(key)) continue;
    const name = policy.required.get(key) ?? policy.optional.get(key) ?? source.name;
    if (policy.required.has(key)) {
      pushFinding(findings, {
        code: "ENVIRONMENT_VARIABLE_REQUIRED",
        severity: "error",
        title: `Required environment variable ${name} is not set`,
        detail: "The project marks this variable as required, but its name is absent from the current process environment. No variable values were read.",
        evidence: `.repoready.toml environment.required: ${name}`,
        recommendation: "Provide this variable through the appropriate local or CI environment, then rerun RepoReady. RepoReady checks presence only.",
        file: ".repoready.toml",
      });
      continue;
    }

    const optional = policy.optional.has(key);
    pushFinding(findings, {
      code: "ENVIRONMENT_VARIABLE_NAME_MISSING",
      severity: "info",
      title: `${optional ? "Optional " : "Conditional "}environment variable ${name} is not set`,
      detail: `The variable name is ${optional ? "marked optional in .repoready.toml" : "listed in .env.example without a required/optional policy"} and is absent from this process environment. No variable values were read.`,
      evidence: optional ? `.repoready.toml environment.optional: ${name}` : source.evidence,
      recommendation: optional
        ? "Set this variable only for tasks that use it; optional variables do not block a scan."
        : "Declare this variable required or optional in .repoready.toml, or set it if needed for the current task.",
      file: optional ? ".repoready.toml" : source.file,
      ...(!optional && source.line !== undefined ? { line: source.line } : {}),
    });
  }
}

async function detectCompose(root: string, findings: Finding[], projects: Set<string>, oversizedFiles: Set<string>): Promise<void> {
  const files = ["compose.yaml", "compose.yml", "docker-compose.yaml", "docker-compose.yml"];
  for (const file of files) {
    const text = await readRegularTextFile(root, file, () => oversizedFiles.add(file));
    if (text === undefined) {
      if (oversizedFiles.has(file)) projects.add("Docker Compose");
      continue;
    }
    projects.add("Docker Compose");
    try {
      const data: unknown = parseYaml(text);
      if (!isComposeRecord(data) || !Object.hasOwn(data, "services")) {
        pushFinding(findings, {
          code: "COMPOSE_SERVICES_MISSING",
          severity: "warning",
          title: "Compose configuration has no services mapping",
          detail: "The file parsed as YAML but does not contain a top-level services mapping.",
          evidence: `${file}: expected a top-level services key`,
          recommendation: "Add the services mapping or rename/remove this file if it is not a Compose configuration.",
          file,
        });
      } else {
        const services = data.services;
        if (!isComposeRecord(services)) {
          pushFinding(findings, {
            code: "COMPOSE_SERVICES_MISSING",
            severity: "warning",
            title: "Compose configuration has no services mapping",
            detail: "The file parsed as YAML but does not contain a top-level services mapping.",
            evidence: `${file}: expected a top-level services mapping`,
            recommendation: "Add the services mapping or rename/remove this file if it is not a Compose configuration.",
            file,
          });
        } else if (Object.keys(services).length === 0) {
          pushFinding(findings, {
            code: "COMPOSE_SERVICES_EMPTY",
            severity: "warning",
            title: "Compose services mapping is empty",
            detail: "No Compose services were found in this configuration.",
            evidence: `${file}: services mapping is empty`,
            recommendation: "Add at least one service or remove the unused Compose file.",
            file,
          });
        } else {
          const entries = Object.entries(services);
          const invalidCount = entries.filter(([, service]) => !isComposeService(service)).length;
          if (invalidCount > 0) {
            pushFinding(findings, {
              code: "COMPOSE_SERVICE_INVALID",
              severity: "error",
              title: "Compose service definitions have an invalid shape",
              detail: `${invalidCount} service definition(s) do not match the supported structural checks. Configuration values are omitted from reports.`,
              evidence: `${file}: services mapping entries or supported fields are invalid`,
              recommendation: "Make each service a mapping and check the supported image, build, env_file, command, entrypoint, and volumes field shapes.",
              file,
            });
          }

          let missingEnvFileCount = 0;
          let missingBindPathCount = 0;
          for (const [, service] of entries) {
            if (!isComposeRecord(service)) continue;

            const envFiles = normalizeEnvFiles(service.env_file);
            if (envFiles) {
              for (const envFile of envFiles) {
                if (!envFile.required) continue;
                const relativePath = safeRelativeReference(envFile.path, false);
                if (!relativePath) continue;
                if (await inspectWorkspacePath(root, relativePath, "file") === "missing") missingEnvFileCount += 1;
              }
            }

            if (Array.isArray(service.volumes)) {
              for (const volume of service.volumes) {
                const source = bindSource(volume);
                if (source === undefined) continue;
                const relativePath = safeRelativeReference(source, true);
                if (!relativePath) continue;
                if (await inspectWorkspacePath(root, relativePath, "file-or-directory") === "missing") missingBindPathCount += 1;
              }
            }
          }

          if (missingEnvFileCount > 0) {
            pushFinding(findings, {
              code: "COMPOSE_ENV_FILE_MISSING",
              severity: "error",
              title: "A required Compose env_file reference is missing",
              detail: `${missingEnvFileCount} required in-workspace relative env_file reference(s) do not point to an existing regular file. Referenced file contents were not read.`,
              evidence: `${file}: required env_file references`,
              recommendation: "Create the required env file or correct its reference. RepoReady checks existence only and never reads its contents.",
              file,
            });
          }

          if (missingBindPathCount > 0) {
            pushFinding(findings, {
              code: "COMPOSE_BIND_PATH_MISSING",
              severity: "warning",
              title: "A relative Compose bind source is missing",
              detail: `${missingBindPathCount} in-workspace relative bind source(s) do not currently exist. Paths and configuration values are omitted from reports.`,
              evidence: `${file}: relative bind mount sources`,
              recommendation: "Create each intended bind source or correct the Compose reference. Some short-syntax mounts may create a directory automatically.",
              file,
            });
          }

          pushFinding(findings, {
            code: "COMPOSE_CONFIG_PARSED",
            severity: "info",
            title: "Docker Compose configuration parsed",
            detail: `The YAML contains a non-empty services mapping with ${Object.keys(services).length} entr${Object.keys(services).length === 1 ? "y" : "ies"}. RepoReady applied selected static checks; no containers were started.`,
            evidence: `${file}: services mapping is present`,
            recommendation: "Use Docker Compose’s own config validation before deployment if you need full interpolation and engine-level checks.",
            file,
          });
        }
      }
    } catch (error) {
      pushFinding(findings, {
        code: "COMPOSE_YAML_INVALID",
        severity: "error",
        title: "Docker Compose file is not valid YAML",
        detail: "The YAML parser rejected this file. Parser snippets are suppressed so configuration values are not echoed into reports.",
        evidence: `${file}: parser error (${error instanceof Error ? error.name : "unknown parser error"})`,
        recommendation: "Correct the YAML syntax, then rerun RepoReady.",
        file,
      });
    }
  }
}

function isComposeRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function normalizeEnvFiles(value: unknown): Array<{ path: string; required: boolean }> | undefined {
  if (typeof value === "string") return value.length > 0 ? [{ path: value, required: true }] : undefined;
  const entries = Array.isArray(value) ? value : [value];
  if (entries.length === 0) return undefined;
  const normalized: Array<{ path: string; required: boolean }> = [];
  for (const entry of entries) {
    if (typeof entry === "string") {
      if (entry.length === 0) return undefined;
      normalized.push({ path: entry, required: true });
      continue;
    }
    if (!isComposeRecord(entry) || typeof entry.path !== "string" || entry.path.length === 0) return undefined;
    if (entry.required !== undefined && typeof entry.required !== "boolean") return undefined;
    normalized.push({ path: entry.path, required: entry.required !== false });
  }
  return normalized;
}

function safeRelativeReference(value: string, bindSource: boolean): string | undefined {
  if (value.length === 0 || value.includes("$") || path.isAbsolute(value) || path.win32.isAbsolute(value)) return undefined;
  if (process.platform !== "win32" && value.includes("\\")) return undefined;
  if (!bindSource) return value;
  const portable = process.platform === "win32" ? value.replaceAll("\\", "/") : value;
  return portable === "." || portable === ".." || portable.startsWith("./") || portable.startsWith("../") ? value : undefined;
}

function bindSource(value: unknown): string | undefined {
  if (typeof value === "string") {
    if (/^[A-Za-z]:[\\/]/.test(value) || value.startsWith("\\\\")) return undefined;
    const separator = value.indexOf(":");
    if (separator <= 0) return undefined;
    return value.slice(0, separator);
  }
  if (!isComposeRecord(value) || value.type !== "bind" || typeof value.source !== "string") return undefined;
  return value.source;
}

function isComposeService(value: unknown): boolean {
  if (!isComposeRecord(value)) return false;
  if (value.image !== undefined && typeof value.image !== "string") return false;
  if (value.build !== undefined && typeof value.build !== "string" && !isComposeRecord(value.build)) return false;
  if (isComposeRecord(value.build) && value.build.context !== undefined && typeof value.build.context !== "string") return false;
  if (value.env_file !== undefined && normalizeEnvFiles(value.env_file) === undefined) return false;
  for (const key of ["command", "entrypoint"]) {
    const command = value[key];
    if (command !== undefined && command !== null && typeof command !== "string" &&
      !(Array.isArray(command) && command.every((part) => typeof part === "string"))) return false;
  }
  if (value.volumes !== undefined) {
    if (!Array.isArray(value.volumes)) return false;
    for (const volume of value.volumes) {
      if (typeof volume === "string") {
        const separator = volume.indexOf(":");
        if (separator <= 0 || separator === volume.length - 1) return false;
        continue;
      }
      if (!isComposeRecord(volume) || typeof volume.type !== "string" || volume.type.length === 0 ||
        typeof volume.target !== "string" || volume.target.length === 0) return false;
      if (volume.source !== undefined && typeof volume.source !== "string") return false;
      if (volume.type === "bind" && (typeof volume.source !== "string" || volume.source.length === 0)) return false;
    }
  }
  return true;
}

export async function scanWorkspace(options: ScanOptions): Promise<ScanResult> {
  const root = path.resolve(options.root);
  const findings: Finding[] = [];
  const projects = new Set<string>();
  const oversizedFiles = new Set<string>();
  const environmentNames = new Set(Array.from(options.environmentNames ?? Object.keys(process.env), environmentNameKey));
  const config = await readRepoReadyConfig(root, () => oversizedFiles.add(".repoready.toml"));
  const toolVersionsText = await readRegularTextFile(root, ".tool-versions", () => oversizedFiles.add(".tool-versions"));
  const nodeToolPins = toolVersionsText === undefined
    ? []
    : parseToolVersionPins(toolVersionsText, new Set(["node", "nodejs"]));
  const pythonToolPins = toolVersionsText === undefined
    ? []
    : parseToolVersionPins(toolVersionsText, new Set(["python"]));

  if (config.present || oversizedFiles.has(".repoready.toml")) projects.add("RepoReady configuration");
  if (config.finding) findings.push(config.finding);

  await detectNodeProject(root, findings, projects, oversizedFiles, nodeToolPins);
  await detectPythonProject(root, findings, projects, oversizedFiles, pythonToolPins);
  await detectGitHubActionsRuntimeParity(root, findings, projects, oversizedFiles, nodeToolPins, pythonToolPins);
  await detectEnvironmentExample(root, findings, environmentNames, projects, config.policy, oversizedFiles);
  await detectCompose(root, findings, projects, oversizedFiles);

  for (const file of [...oversizedFiles].sort()) {
    pushFinding(findings, {
      code: "SCAN_METADATA_TOO_LARGE",
      severity: "warning",
      title: "A supported metadata file exceeds the inspection limit",
      detail: `The file is larger than ${MAX_METADATA_FILE_BYTES} bytes and was not parsed. File contents are not included in this report.`,
      evidence: `${file}: exceeds the ${MAX_METADATA_FILE_BYTES}-byte metadata limit`,
      recommendation: "Reduce or split this metadata file, then rerun RepoReady. Use the ecosystem’s own tooling to inspect generated or unusually large files.",
      file,
    });
  }

  if (projects.size === 0 && oversizedFiles.size === 0) {
    pushFinding(findings, {
      code: "NO_SUPPORTED_PROJECT_FOUND",
      severity: "info",
      title: "No supported project configuration found",
      detail: "RepoReady did not find Node.js, Python, .env.example, or Docker Compose configuration in this directory.",
      evidence: root,
      recommendation: "Run RepoReady from the project root or use --root to select it.",
    });
  }

  const finalFindings = applyFindingSuppressions(findings, config.suppressions);

  return {
    schemaVersion: 1,
    root,
    scannedAt: new Date().toISOString(),
    detectedProjects: [...projects].sort(),
    findings: finalFindings,
    summary: summarize(finalFindings),
  };
}
