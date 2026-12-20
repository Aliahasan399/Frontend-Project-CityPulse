export interface ExportColumn {
  key: string;
  label: string;
}

export interface AnalyticsRow {
  label: string;
  value: number;
}

export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function toCsv<T extends object>(columns: ExportColumn[], rows: T[]): string {
  const header = columns.map((column) => escapeCsvCell(column.label)).join(",");
  const body = rows.map((row) =>
    columns
      .map((column) => escapeCsvCell((row as Record<string, string | number | null | undefined>)[column.key]))
      .join(","),
  );
  return `\uFEFF${[header, ...body].join("\r\n")}\r\n`;
}

export function downloadTextFile(input: {
  filename: string;
  content: string;
  mimeType: string;
}): void {
  const blob = new Blob([input.content], { type: `${input.mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = input.filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface AnalyticsExportPayload {
  exportedAt: string;
  dataset: string;
  metricLabel: string;
  areaLabel: string;
  rangeLabel: string;
  unit: string;
  status: string;
  provider: string;
  attribution: string;
  licence: string;
  dataMode: "live" | "demo";
  notes: string[];
  rows: AnalyticsRow[];
  summary: {
    count: number;
    latest: number | null;
    average: number | null;
    minimum: number | null;
    maximum: number | null;
  };
}

export function summarizeRows(rows: AnalyticsRow[]): AnalyticsExportPayload["summary"] {
  if (rows.length === 0) {
    return { count: 0, latest: null, average: null, minimum: null, maximum: null };
  }
  const values = rows.map((row) => row.value);
  const latest = values[values.length - 1] ?? null;
  const sum = values.reduce((total, value) => total + value, 0);
  return {
    count: rows.length,
    latest: latest === null ? null : Math.round(latest * 100) / 100,
    average: Math.round((sum / values.length) * 100) / 100,
    minimum: Math.round(Math.min(...values) * 100) / 100,
    maximum: Math.round(Math.max(...values) * 100) / 100,
  };
}

export function buildAnalyticsJson(payload: AnalyticsExportPayload): string {
  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function buildAnalyticsCsv(payload: AnalyticsExportPayload): string {
  return toCsv(
    [
      { key: "label", label: "time_or_category" },
      { key: "value", label: `value_${payload.unit}` },
    ],
    payload.rows,
  );
}

export function buildAnalyticsSummaryMarkdown(payload: AnalyticsExportPayload): string {
  const summary = payload.summary;
  const notes = payload.notes.map((note) => `- ${note}`).join("\n");
  return [
    "# CityPulse analytics summary",
    "",
    `- **Exported:** ${payload.exportedAt}`,
    `- **Dataset:** ${payload.dataset}`,
    `- **Metric:** ${payload.metricLabel} (${payload.unit})`,
    `- **Geography / area:** ${payload.areaLabel}`,
    `- **Range:** ${payload.rangeLabel}`,
    `- **Data mode:** ${payload.dataMode === "demo" ? "Demonstration (simulated)" : "Live / available"}`,
    `- **Status:** ${payload.status}`,
    `- **Provider:** ${payload.provider}`,
    `- **Attribution:** ${payload.attribution}`,
    `- **Licence:** ${payload.licence}`,
    "",
    "## Summary statistics",
    "",
    "| Statistic | Value |",
    "| --- | --- |",
    `| Points | ${summary.count} |`,
    `| Latest | ${summary.latest ?? "—"} ${payload.unit} |`,
    `| Average | ${summary.average ?? "—"} ${payload.unit} |`,
    `| Minimum | ${summary.minimum ?? "—"} ${payload.unit} |`,
    `| Maximum | ${summary.maximum ?? "—"} ${payload.unit} |`,
    "",
    "## Notes and limitations",
    "",
    notes || "- No additional notes.",
    "",
    "## Data rows",
    "",
    "| Time or category | Value |",
    "| --- | --- |",
    ...payload.rows.map((row) => `| ${row.label.replace(/\|/g, "\\|")} | ${row.value} |`),
    "",
    "_Generated locally in the browser by CityPulse. No data was uploaded._",
    "",
  ].join("\n");
}

export function slugifyFilePart(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "view";
}
