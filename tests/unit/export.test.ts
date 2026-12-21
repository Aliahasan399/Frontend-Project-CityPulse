import { describe, expect, it } from "vitest";
import {
  buildAnalyticsCsv,
  buildAnalyticsJson,
  buildAnalyticsSummaryMarkdown,
  escapeCsvCell,
  slugifyFilePart,
  summarizeRows,
  toCsv,
  type AnalyticsExportPayload,
} from "@/lib/export";

const rows = [
  { label: "2026-12-20T00:00:00.000Z", value: 120 },
  { label: "2026-12-20T01:00:00.000Z", value: 160 },
  { label: "2026-12-20T02:00:00.000Z", value: 140 },
];

const payload: AnalyticsExportPayload = {
  exportedAt: "2026-12-20T06:00:00.000Z",
  dataset: "Demo dataset",
  metricLabel: "US AQI",
  areaLabel: "Farmgate",
  rangeLabel: "Last 24 hours",
  unit: "US AQI",
  status: "simulated",
  provider: "CityPulse",
  attribution: "Demo",
  licence: "MIT",
  dataMode: "demo",
  notes: ["Simulated values."],
  rows,
  summary: summarizeRows(rows),
};

describe("analytics export helpers", () => {
  it("escapes CSV cells with commas, quotes, and newlines", () => {
    expect(escapeCsvCell("plain")).toBe("plain");
    expect(escapeCsvCell("a, b")).toBe('"a, b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvCell("line1\nline2")).toBe('"line1\nline2"');
    expect(escapeCsvCell(null)).toBe("");
    expect(escapeCsvCell(42)).toBe("42");
  });

  it("builds CSV with BOM, CRLF, headers, and rows", () => {
    const csv = toCsv(
      [
        { key: "label", label: "time" },
        { key: "value", label: "aqi, us" },
      ],
      rows,
    );
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("time,\"aqi, us\"\r\n");
    expect(csv.split("\r\n").filter(Boolean)).toHaveLength(4);
  });

  it("summarizes rows accurately and handles empty input", () => {
    expect(summarizeRows(rows)).toEqual({
      count: 3,
      latest: 140,
      average: 140,
      minimum: 120,
      maximum: 160,
    });
    expect(summarizeRows([])).toEqual({
      count: 0,
      latest: null,
      average: null,
      minimum: null,
      maximum: null,
    });
  });

  it("includes provenance and values in JSON, CSV, and Markdown summary", () => {
    const json = JSON.parse(buildAnalyticsJson(payload)) as AnalyticsExportPayload;
    expect(json.dataset).toBe("Demo dataset");
    expect(json.rows).toHaveLength(3);
    expect(json.summary.maximum).toBe(160);

    const csv = buildAnalyticsCsv(payload);
    expect(csv).toContain("time_or_category,value_US AQI");
    expect(csv).toContain("2026-12-20T01:00:00.000Z,160");

    const markdown = buildAnalyticsSummaryMarkdown(payload);
    expect(markdown).toContain("# CityPulse analytics summary");
    expect(markdown).toContain("**Provider:** CityPulse");
    expect(markdown).toContain("| Maximum | 160 US AQI |");
    expect(markdown).toContain("Simulated values.");
    expect(markdown).toContain("No data was uploaded");
  });

  it("creates safe file slugs", () => {
    expect(slugifyFilePart("US AQI — Farmgate (demo)")).toBe("us-aqi-farmgate-demo");
    expect(slugifyFilePart("!!!")).toBe("view");
  });
});
