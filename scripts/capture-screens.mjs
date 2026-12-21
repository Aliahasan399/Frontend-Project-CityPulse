import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const BASE = process.env.QA_BASE_URL ?? "http://localhost:3000";
const OUT = path.resolve("docs/screenshots");
await mkdir(OUT, { recursive: true });

const DESKTOP_ROUTES = [
  { name: "dashboard", path: "/" },
  { name: "explore", path: "/explore" },
  { name: "journeys", path: "/journeys" },
  { name: "transit", path: "/transit" },
  { name: "transit-detail", path: "/transit/metro-m6" },
  { name: "traffic", path: "/traffic" },
  { name: "environment", path: "/environment" },
  { name: "weather", path: "/weather" },
  { name: "alerts", path: "/alerts" },
  { name: "nearby", path: "/nearby" },
  { name: "analytics", path: "/analytics" },
  { name: "my-city", path: "/my-city" },
  { name: "settings", path: "/settings" },
  { name: "sources", path: "/sources" },
  { name: "about", path: "/about" },
];

const MOBILE_ROUTES = [
  { name: "dashboard", path: "/" },
  { name: "explore", path: "/explore" },
  { name: "journeys", path: "/journeys" },
  { name: "alerts", path: "/alerts" },
  { name: "traffic", path: "/traffic" },
  { name: "weather", path: "/weather" },
];

const browser = await chromium.launch({ channel: "chrome" });
const report = { desktop: [], mobile: [], consoleErrors: [] };

async function inspectPage(context, route, viewportName) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  page.on("requestfailed", (request) => {
    const url = request.url();
    if (!url.includes("tiles.openfreemap") && !url.includes("basemaps.cartocdn") && !url.includes("fonts.openfreemap")) {
      errors.push(`requestfailed: ${url} ${request.failure()?.errorText ?? ""}`);
    }
  });
  const response = await page.goto(`${BASE}${route.path}`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(route.name === "explore" || route.name === "dashboard" || route.name === "nearby" ? 5500 : 2500);
  const metrics = await page.evaluate(() => {
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    return {
      title: document.title,
      overflowPx: overflow,
      h1: document.querySelector("h1")?.textContent?.trim() ?? null,
      panels: document.querySelectorAll(".panel").length,
      height: document.documentElement.scrollHeight,
    };
  });
  await page.screenshot({
    path: path.join(OUT, `${viewportName}-${route.name}.png`),
    fullPage: true,
  });
  const entry = {
    name: route.name,
    path: route.path,
    status: response?.status() ?? 0,
    ...metrics,
    errors,
  };
  if (viewportName === "desktop") report.desktop.push(entry);
  else report.mobile.push(entry);
  for (const error of errors) report.consoleErrors.push({ page: `${viewportName}:${route.name}`, error });
  await page.close();
}

const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
for (const route of DESKTOP_ROUTES) await inspectPage(desktop, route, "desktop");
await desktop.close();

const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
for (const route of MOBILE_ROUTES) await inspectPage(mobile, route, "mobile");
await mobile.close();

await browser.close();
console.log(JSON.stringify(report, null, 2));
if (report.consoleErrors.length > 0 || [...report.desktop, ...report.mobile].some((entry) => entry.overflowPx > 1 || entry.status >= 400)) {
  process.exitCode = 1;
}
