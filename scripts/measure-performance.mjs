import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";

const BASE = process.env.QA_BASE_URL ?? "http://localhost:3000";
const ROUTES = [
  { name: "dashboard", path: "/", settleMs: 5000 },
  { name: "explore", path: "/explore", settleMs: 5500 },
  { name: "journeys", path: "/journeys", settleMs: 2500 },
  { name: "environment", path: "/environment", settleMs: 3500 },
  { name: "analytics", path: "/analytics", settleMs: 3500 },
];

const browser = await chromium.launch({ channel: "chrome" });
const results = [];

// Warm the browser once (font cache, GPU process) so the first measured page is not penalised by cold startup.
{
  const warm = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const warmPage = await warm.newPage();
  await warmPage.goto(`${BASE}/about`, { waitUntil: "load" });
  await warmPage.waitForTimeout(1200);
  await warm.close();
}

async function measure(context, route, device, throttled) {
  const page = await context.newPage();
  const client = await context.newCDPSession(page);
  if (throttled) {
    await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await client.send("Network.enable");
    await client.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
      connectionType: "cellular4g",
    });
  }
  await page.addInitScript(() => {
    window.__cpMetrics = { lcp: 0, cls: 0, longTasks: 0, lcpElement: "" };
    try {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) {
          window.__cpMetrics.lcp = last.startTime;
          window.__cpMetrics.lcpElement = last.element?.tagName ?? "";
        }
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__cpMetrics.cls += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((list) => {
        window.__cpMetrics.longTasks += list.getEntries().length;
      }).observe({ type: "longtask", buffered: true });
    } catch {
      // Older engines may lack an observer type; values stay at 0.
    }
  });

  await page.goto(`${BASE}${route.path}`, { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(route.settleMs);

  const data = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const paints = performance.getEntriesByType("paint");
    const resources = performance.getEntriesByType("resource");
    const fcp = paints.find((entry) => entry.name === "first-contentful-paint")?.startTime ?? null;
    const scriptResources = resources.filter((entry) => entry.initiatorType === "script");
    const sumTransfer = (items) =>
      Math.round(items.reduce((sum, entry) => sum + (entry.transferSize || 0), 0) / 1024);
    const sumDecoded = (items) =>
      Math.round(items.reduce((sum, entry) => sum + (entry.decodedBodySize || 0), 0) / 1024);
    const custom = window.__cpMetrics ?? { lcp: 0, cls: 0, longTasks: 0, lcpElement: "" };
    return {
      ttfbMs: nav ? Math.round(nav.responseStart) : null,
      fcpMs: fcp !== null ? Math.round(fcp) : null,
      lcpMs: Math.round(custom.lcp),
      lcpElement: custom.lcpElement,
      cls: Number(custom.cls.toFixed(4)),
      longTasks: custom.longTasks,
      domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      loadMs: nav ? Math.round(nav.loadEventEnd) : null,
      transferKb: sumTransfer(resources),
      scriptTransferKb: sumTransfer(scriptResources),
      scriptDecodedKb: sumDecoded(scriptResources),
      resourceCount: resources.length,
      domNodes: document.querySelectorAll("*").length,
      canvasCount: document.querySelectorAll("canvas").length,
    };
  });
  await page.close();
  results.push({ device, throttled, route: route.name, path: route.path, ...data });
}

const desktopOptions = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };
for (const route of ROUTES) {
  const desktop = await browser.newContext(desktopOptions);
  await measure(desktop, route, "desktop", false);
  await desktop.close();
}

const mobileOptions = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};
for (const route of ROUTES.slice(0, 2)) {
  const mobile = await browser.newContext(mobileOptions);
  await measure(mobile, route, "mobile-throttled", true);
  await mobile.close();
}

await browser.close();
await writeFile("docs/performance-metrics.json", JSON.stringify({ collectedAt: new Date().toISOString(), baseUrl: BASE, results }, null, 2));
console.log(JSON.stringify(results, null, 2));
