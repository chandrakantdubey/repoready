# JSON result contract, version 1

`repoready scan --format json` emits a `ScanResult` object. Its published JSON Schema is [`schemas/scan-result.v1.schema.json`](../schemas/scan-result.v1.schema.json). The MCP `scan_workspace` tool returns the same fields; its `root` is relative to the MCP workspace boundary. The separate `get_finding_details` tool returns `schemaVersion`, a relative `root`, and a `findings` array.

## Fields

| Field | Meaning |
|---|---|
| `schemaVersion` | Integer contract version; currently `1`. |
| `root` | Selected scan root. CLI JSON contains the resolved absolute path. MCP output replaces it with a workspace-relative label. |
| `scannedAt` | UTC ISO 8601 scan time. |
| `detectedProjects` | Sorted project/configuration labels recognized at the selected root. |
| `findings` | Evidence-backed findings. Consumers should not depend on array order or assume the code set is closed. |
| `summary` | Counts of emitted `error`, `warning`, and `info` findings. |

Each finding has `code`, `severity`, `title`, `detail`, `evidence`, and `recommendation`. `file` and 1-based `line` are optional and relative to the selected root. Evidence may include declared configuration values but never values from `.env` or the current process environment.

New finding codes may be added without changing schema version 1; consumers must tolerate unknown codes. The v1 schema is closed to additional object properties. Adding fields or changing required fields, field meanings, or value types requires a new `schemaVersion` and schema document.

## Exit status

- Default mode exits nonzero when any finding has `error` severity.
- `--strict` exits nonzero when a finding has `warning` or `error` severity.
- `info` findings never fail a scan.

Finding codes, default severities, evidence sources, and recommended response are listed in [`FINDINGS.md`](FINDINGS.md). Supported files and parser limits are in [`SUPPORTED_CONFIGS.md`](SUPPORTED_CONFIGS.md).
