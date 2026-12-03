import { isMap, isNode, isScalar, isSeq, LineCounter, parseDocument } from "yaml";

export type RuntimeName = "node" | "python";

export interface WorkflowRuntimeDeclaration {
  runtime: RuntimeName;
  file: string;
  line: number;
  versions: string[];
  versionFile?: string;
  unresolved: boolean;
}

export interface WorkflowParseResult {
  declarations: WorkflowRuntimeDeclaration[];
  invalid: boolean;
}

function mapValue(node: unknown, key: string): unknown {
  if (!isMap(node)) return undefined;
  for (const pair of node.items) {
    if (isScalar(pair.key) && pair.key.value === key) return pair.value;
  }
  return undefined;
}

function scalarText(node: unknown): string | undefined {
  if (!isScalar(node)) return undefined;
  const value = node.value;
  if (typeof value === "string") return value;
  if (typeof value === "number") return typeof node.source === "string" ? node.source : String(value);
  return undefined;
}

function nodeLine(node: unknown, counter: LineCounter): number | undefined {
  if (!isNode(node) || !node.range) return undefined;
  const line = counter.linePos(node.range[0]).line;
  return line > 0 ? line : undefined;
}

function resolveVersionValue(valueNode: unknown, matrixNode: unknown): { versions: string[]; unresolved: boolean } {
  const raw = scalarText(valueNode);
  if (raw === undefined) return { versions: [], unresolved: true };

  const matrixReference = raw.match(/^\$\{\{\s*matrix\.([A-Za-z_][A-Za-z0-9_-]*)\s*\}\}$/);
  if (!matrixReference) return { versions: [raw], unresolved: false };

  if (mapValue(matrixNode, "include") !== undefined || mapValue(matrixNode, "exclude") !== undefined) {
    return { versions: [], unresolved: true };
  }
  const axis = mapValue(matrixNode, matrixReference[1] ?? "");
  if (isSeq(axis)) {
    if (axis.items.length === 0 || axis.items.length > 100) return { versions: [], unresolved: true };
    const versions = axis.items.map(scalarText);
    if (versions.length > 0 && versions.every((version): version is string => version !== undefined)) {
      return { versions, unresolved: false };
    }
  } else {
    const version = scalarText(axis);
    if (version !== undefined) return { versions: [version], unresolved: false };
  }
  return { versions: [], unresolved: true };
}

export function parseWorkflowRuntimeDeclarations(text: string, file: string): WorkflowParseResult {
  const lineCounter = new LineCounter();
  const document = parseDocument(text, { lineCounter, uniqueKeys: true, schema: "core" });
  if (document.errors.length > 0 || !isMap(document.contents)) return { declarations: [], invalid: true };

  const jobsNode = mapValue(document.contents, "jobs");
  if (!isMap(jobsNode)) return { declarations: [], invalid: false };

  const declarations: WorkflowRuntimeDeclaration[] = [];
  for (const jobPair of jobsNode.items) {
    if (scalarText(jobPair.key) === undefined || !isMap(jobPair.value)) continue;
    const matrixNode = mapValue(mapValue(jobPair.value, "strategy"), "matrix");
    const stepsNode = mapValue(jobPair.value, "steps");
    if (!isSeq(stepsNode)) continue;

    for (const stepNode of stepsNode.items) {
      const usesNode = mapValue(stepNode, "uses");
      const uses = scalarText(usesNode)?.toLowerCase();
      const runtime: RuntimeName | undefined = /^actions\/setup-node@[^/]+$/.test(uses ?? "")
        ? "node"
        : /^actions\/setup-python@[^/]+$/.test(uses ?? "")
          ? "python"
          : undefined;
      if (!runtime) continue;

      const inputsNode = mapValue(stepNode, "with");
      const usesLine = nodeLine(usesNode, lineCounter);
      if (!isMap(inputsNode)) {
        if (usesLine !== undefined) {
          declarations.push(runtime === "python"
            ? { runtime, file, line: usesLine, versions: [], versionFile: ".python-version", unresolved: false }
            : { runtime, file, line: usesLine, versions: [], unresolved: true });
        }
        continue;
      }
      const versionInput = runtime === "node" ? "node-version" : "python-version";
      const versionFileInput = runtime === "node" ? "node-version-file" : "python-version-file";
      const versionNode = mapValue(inputsNode, versionInput);
      const versionFileNode = mapValue(inputsNode, versionFileInput);
      const versionFile = scalarText(versionFileNode);
      const versionLine = nodeLine(versionNode ?? versionFileNode ?? usesNode, lineCounter);
      if (versionLine === undefined) continue;

      if (versionNode === undefined && versionFileNode !== undefined) {
        declarations.push({
          runtime,
          file,
          line: versionLine,
          versions: [],
          ...(versionFile === undefined ? {} : { versionFile }),
          unresolved: versionFile === undefined,
        });
        continue;
      }
      if (versionNode === undefined) {
        if (runtime === "python") {
          declarations.push({ runtime, file, line: versionLine, versions: [], versionFile: ".python-version", unresolved: false });
          continue;
        }
        declarations.push({ runtime, file, line: versionLine, versions: [], unresolved: true });
        continue;
      }

      const resolved = resolveVersionValue(versionNode, matrixNode);
      declarations.push({ runtime, file, line: versionLine, ...resolved });
    }
  }

  return { declarations, invalid: false };
}
