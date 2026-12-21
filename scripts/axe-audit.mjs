import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";

const BASE = process.env.QA_BASE_URL ?? "http://localhost:3000";
const PAGES = [
  "/",
  "/explore",
  "/journeys",
  "/transit",
  "/transit/metro-m6",
  "/traffic",
  "/environment",
  "/weather",
  "/alerts",
  "/nearby",
  "/analytics",
  "/my-city",
  "/settings",
  "/sources",
  "/about",
];

const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const byRule = {};
const report = [];

for (const path of PAGES) {
  await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(path === "/" || path === "/explore" || path === "/nearby" ? 3000 : 800);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .exclude(".maplibregl-ctrl-attrib")
    .exclude(".maplibregl-ctrl-logo")
    .analyze();
  const entry = { path, violations: [] };
  for (const violation of results.violations) {
    entry.violations.push({ id: violation.id, impact: violation.impact, nodes: violation.nodes.length });
    const bucket = (byRule[violation.id] ??= { impact: violation.impact, help: violation.help, pages: new Set(), samples: new Map() });
    bucket.pages.add(path);
    for (const node of violation.nodes) {
      const target = node.target.join(" ");
      if (!bucket.samples.has(target)) {
        bucket.samples.set(target, {
          target,
          summary: node.failureSummary?.split("\n").slice(0, 4).join(" | "),
        });
      }
    }
  }
  report.push(entry);
}

const summary = Object.entries(byRule).map(([id, value]) => ({
  id,
  impact: value.impact,
  help: value.help,
  pages: Array.from(value.pages),
  samples: Array.from(value.samples.values()).slice(0, 25),
  totalUniqueTargets: value.samples.size,
}));

await writeFile("docs/accessibility-axe-raw.json", JSON.stringify({ summary, report }, null, 2));
console.log(JSON.stringify(summary, null, 2));
await browser.close();
