export type Severity = "error" | "warning" | "info";

export interface Finding {
  code: string;
  severity: Severity;
  title: string;
  detail: string;
  evidence: string;
  recommendation: string;
  file?: string;
  line?: number;
}

export interface ScanResult {
  schemaVersion: 1;
  root: string;
  scannedAt: string;
  detectedProjects: string[];
  findings: Finding[];
  summary: Record<Severity, number>;
}

export interface ScanOptions {
  root: string;
  environmentNames?: Iterable<string>;
}
