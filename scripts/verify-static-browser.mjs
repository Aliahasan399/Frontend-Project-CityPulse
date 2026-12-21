// Browser verification of the GitHub Pages static export served under /Frontend-Project-CityPulse/.
// Mirrors GitHub Pages: unknown paths return 404.html, nested routes are directory index.html files.
// Usage: node scripts/verify-static-browser.mjs [baseURL] [--progress] [--json=path]
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
const BASE_URL = args.find((a) => !a.startsWith("--")) ?? "http://localhost:4321/Frontend-Project-CityPulse/";
const PROGRESS = args.includes("--progress");
const JSON_OUT = args.find((a) => a.startsWith("--json="))?.slice("--json=".length);
const log = (message) => {
  if (PROGRESS) console.log(message);
};

const ROUTES = [
  ["", /Dhaka\./],
  ["explore/", "Explore Dhaka"],
  ["journeys/", "Journey planner"],
  ["transit/", "Public transport"],
  ["transit/metro-m6/", /MRT Line 6/],
  ["traffic/", "Traffic intelligence"],
  ["environment/", "Air & environment"],
  ["weather/", "Weather & daily conditions"],
  ["alerts/", "Incident & alert center"],
  ["nearby/", "Nearby essential services"],
  ["analytics/", "Analytics lab"],
  ["my-city/", "My City"],
  ["settings/", "Settings"],
  ["sources/", "Data sources & transparency"],
  ["about/", "About CityPulse"],
];

const results = { baseURL: BASE_URL, routes: [], external: [], sw: {}, offline: {}, notFound: {}, local: {}, mobile: {} };
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(`console: ${message.text()}`);
  });

  // 1. Every route opens directly, renders its heading, has no overflow, no console errors.
  for (const [path, heading] of ROUTES) {
    consoleErrors.length = 0;
    const response = await page.goto(`${BASE_URL}${path}`, { waitUntil: "domcontentloaded" });
    const status = response?.status() ?? 0;
    const h1 = page.getByRole("heading", { level: 1 });
    await h1.first().waitFor({ timeout: 20000 });
    const text = (await h1.first().textContent()) ?? "";
    const matched = heading instanceof RegExp ? heading.test(text) : text.includes(heading);
    await page.waitForTimeout(path === "" || path === "explore/" ? 4000 : 900);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    results.routes.push({ path: path || "/", status, matched, text: text.trim().slice(0, 60), overflow, consoleErrors: [...consoleErrors] });
    log(`route ${path || "/"} status=${status} matched=${matched} overflow=${overflow} errors=${consoleErrors.length}`);
  }

  // 2. MapLibre on Explore: canvas, attribution, and tile requests.
  {
    const requests = [];
    const onRequest = (request) => requests.push(request.url());
    page.on("request", onRequest);
    consoleErrors.length = 0;
    await page.goto(`${BASE_URL}explore/`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".maplibregl-canvas", { timeout: 20000 });
    await page.waitForTimeout(6000);
    const map = await page.evaluate(() => ({
      canvas: !!document.querySelector(".maplibregl-canvas"),
      attribution: document.querySelector(".maplibregl-ctrl-attrib")?.textContent?.slice(0, 120) ?? null,
    }));
    const tileRequests = requests.filter((url) => /openfreemap|cartocdn|maptiler|tile/i.test(url));
    results.map = { ...map, tileRequestCount: tileRequests.length, sampleTile: tileRequests[0] ?? null, consoleErrors: [...consoleErrors] };
    page.off("request", onRequest);
    log(`map canvas=${map.canvas} tiles=${tileRequests.length} errors=${consoleErrors.length}`);
  }

  // 3. Live providers: Open-Meteo weather + air quality, Overpass/Nominatim nearby, Photon search.
  {
    const calls = [];
    const onRequest = (request) => {
      const url = request.url();
      if (/open-meteo|overpass|nominatim|photon\.komoot/.test(url)) calls.push(url.slice(0, 90));
    };
    page.on("request", onRequest);
    consoleErrors.length = 0;
    await page.goto(`${BASE_URL}`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Use available data" }).click();
    await page.goto(`${BASE_URL}weather/`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(6000);
    const weather = await page.locator("span.font-display").filter({ hasText: "°C" }).first().textContent().catch(() => null);
    await page.goto(`${BASE_URL}environment/`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(6000);
    const aqi = await page.locator("p.font-display").first().textContent().catch(() => null);
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(1000);
    let photonResult = null;
    const searchInput = page.locator('input[type="search"]').first();
    if (await searchInput.count()) {
      await searchInput.fill("Dhanmondi");
      await page.waitForTimeout(700);
      await page.locator('form button[type="submit"]').first().click();
      try {
        await page.waitForSelector('section[aria-label="OpenStreetMap results"]', { timeout: 25000 });
        photonResult = { section: true, results: await page.locator('section[aria-label="OpenStreetMap results"] button').count() };
      } catch {
        photonResult = "timeout";
      }
      await page.keyboard.press("Escape");
    }
    await page.goto(`${BASE_URL}nearby/`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    await page.getByRole("button", { name: "Pharmacies", exact: true }).click();
    const find = page.getByRole("button", { name: "Find nearby" });
    if (await find.count()) await find.click();
    let nearbyCount = 0;
    try {
      await page.waitForFunction(
        () => /OpenStreetMap data via|Nearby places could not be loaded|No places found/.test(document.body.innerText),
        undefined,
        { timeout: 45000 },
      );
      nearbyCount = await page.locator('section[aria-label="Nearby list"] li button').count();
    } catch {
      nearbyCount = -1;
    }
    const nearbyError = await page.getByText("Nearby places could not be loaded").count();
    const nearbySource = (await page.getByText(/OpenStreetMap data via/).first().textContent().catch(() => null))?.trim() ?? null;
    // A 502 from Overpass is the documented transient upstream state handled by the bounded Nominatim fallback.
    const providerConsoleErrors = consoleErrors.filter((message) => !/status of 50[234]/.test(message));
    results.external = {
      weather,
      aqi,
      nearbyCount,
      nearbyError: nearbyError > 0,
      nearbySource,
      photonResult,
      providerRequests: [...new Set(calls)],
      providerConsoleErrors,
    };
    page.off("request", onRequest);
    log(`external weather=${weather} aqi=${aqi} nearby=${nearbyCount} nearbyError=${nearbyError} photon=${JSON.stringify(photonResult)} errors=${providerConsoleErrors.length}`);
  }

  // 4. PWA: manifest, icons, service worker scope + cache update behaviour + offline shell.
  {
    const pwa = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pp = await pwa.newPage();
    const pwaErrors = [];
    pp.on("pageerror", (error) => pwaErrors.push(error.message));
    await pp.goto(`${BASE_URL}`, { waitUntil: "load" });
    const sw = await pp.evaluate(async () => {
      const manifest = document.querySelector('link[rel="manifest"]')?.getAttribute("href") ?? null;
      const registration = await Promise.race([
        navigator.serviceWorker.ready.then((r) => r),
        new Promise((resolve) => setTimeout(() => resolve(null), 12000)),
      ]);
      return {
        manifest,
        controller: !!navigator.serviceWorker.controller,
        scope: registration?.scope ?? null,
        active: registration?.active?.state ?? null,
        scriptURL: registration?.active?.scriptURL ?? null,
      };
    });
    const manifestResponse = await pwa.request.get(`${BASE_URL}manifest.webmanifest`);
    const manifest = await manifestResponse.json();
    const icon = await pwa.request.get(`${BASE_URL}icons/icon-512.png`);
    const icon192 = await pwa.request.get(`${BASE_URL}icons/icon-192.png`);

    // Cache update: seed an old-version cache, then re-register the worker (as a new release would) and confirm it is removed.
    await pp.evaluate(async () => {
      const cache = await caches.open("citypulse-shell-v1");
      await cache.put("/stale-probe", new Response("stale", { status: 200 }));
    });
    const cachesBefore = await pp.evaluate(async () => (await caches.keys()).sort());
    const cacheUpdate = await pp.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) await reg.unregister();
      const fresh = await navigator.serviceWorker.register("/Frontend-Project-CityPulse/sw.js?release-check=1", { scope: "/Frontend-Project-CityPulse/" });
      await navigator.serviceWorker.ready;
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return { active: fresh.active?.state ?? null, keys: (await caches.keys()).sort() };
    });
    await pp.reload({ waitUntil: "load" });
    await pp.waitForTimeout(2500);

    // Offline: cached command center still loads; an uncached nested route gets the offline shell; back online loads the real page.
    await pwa.setOffline(true);
    await pp.goto(`${BASE_URL}`, { waitUntil: "domcontentloaded" });
    const offlineHome = { title: await pp.title(), h1: (await pp.locator("h1").first().textContent().catch(() => null))?.trim() ?? null };
    await pp.goto(`${BASE_URL}sources/`, { waitUntil: "domcontentloaded" }).catch(() => {});
    const offlineOther = {
      title: await pp.title(),
      h1: (await pp.locator("h1").first().textContent().catch(() => null))?.trim() ?? null,
      link: await pp.locator("a").first().getAttribute("href").catch(() => null),
    };
    await pwa.setOffline(false);
    await pp.goto(`${BASE_URL}sources/`, { waitUntil: "domcontentloaded" });
    const backOnline = { title: await pp.title(), h1: (await pp.locator("h1").first().textContent().catch(() => null))?.trim() ?? null };
    await pwa.close();

    results.sw = {
      ...sw,
      manifestStatus: manifestResponse.status(),
      manifestStart: manifest.start_url,
      manifestScope: manifest.scope,
      iconStatus: icon.status(),
      icon192Status: icon192.status(),
      cachesBefore,
      cacheUpdate,
      pwaErrors,
    };
    results.offline = { offlineHome, offlineOther, backOnline };
    log(`sw scope=${sw.scope} active=${sw.active} cacheUpdate=${JSON.stringify(cacheUpdate.keys)} offlineOther=${offlineOther.title}`);
  }

  // 5. Custom 404 page.
  {
    const nf = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const np = await nf.newPage();
    const response = await np.goto(`${BASE_URL}this-route-does-not-exist/`, { waitUntil: "domcontentloaded" });
    const status = response?.status() ?? 0;
    const notFoundHeading = (await np.getByRole("heading", { level: 1 }).first().textContent({ timeout: 10000 }).catch(() => null))?.trim() ?? null;
    const homeHref = await np.locator('a[href="/Frontend-Project-CityPulse/"]').first().getAttribute("href").catch(() => null);
    await nf.close();
    results.notFound = { status, heading: notFoundHeading, homeHref };
    log(`404 status=${status} heading=${notFoundHeading} homeHref=${homeHref}`);
  }

  // 6. Local-first persistence: theme + Bangla preference survive reload; a saved alert survives reload in IndexedDB.
  {
    const local = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const lp = await local.newPage();
    const localErrors = [];
    lp.on("pageerror", (error) => localErrors.push(error.message));
    await lp.goto(`${BASE_URL}settings/`, { waitUntil: "domcontentloaded" });
    await lp.waitForTimeout(1800);
    const themeGroup = lp.locator('[role="radiogroup"]').nth(1);
    await themeGroup.locator("label").nth(1).click({ force: true });
    await lp.waitForTimeout(700);
    await lp.locator('label:has-text("বাংলা") input').first().click({ force: true });
    await lp.waitForTimeout(700);
    const afterClick = await lp.evaluate(() => ({ lang: document.documentElement.lang, theme: document.documentElement.dataset.theme ?? null }));
    await lp.reload({ waitUntil: "domcontentloaded" });
    await lp.waitForTimeout(1500);
    const persisted = await lp.evaluate(() => ({
      theme: document.documentElement.dataset.theme ?? null,
      lang: document.documentElement.lang,
      prefs: Object.keys(localStorage).filter((key) => key.includes("citypulse")),
      h1: document.querySelector("h1")?.textContent?.trim() ?? null,
    }));
    await lp.goto(`${BASE_URL}alerts/`, { waitUntil: "domcontentloaded" });
    await lp.waitForTimeout(1800);
    await lp.getByRole("button").filter({ hasText: /বিস্তারিত|View details/ }).first().click().catch(() => {});
    await lp.waitForTimeout(900);
    const bookmark = lp.locator('button[aria-label^="সতর্কতা সংরক্ষণ"], button[aria-label^="Save alert"]').first();
    let bookmarked = false;
    if (await bookmark.count()) {
      await bookmark.click();
      bookmarked = true;
    }
    await lp.waitForTimeout(700);
    await lp.reload({ waitUntil: "domcontentloaded" });
    await lp.waitForTimeout(1800);
    const alertState = await lp.locator('button[aria-label^="সংরক্ষিত সতর্কতা সরান"], button[aria-label^="Remove saved alert"]').count();
    const idbDatabases = await lp.evaluate(async () => (indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : []));
    await local.close();
    results.local = { afterClick, ...persisted, bookmarked, alertState, idbDatabases, localErrors };
    log(`local afterClick=${JSON.stringify(afterClick)} persistedLang=${persisted.lang} theme=${persisted.theme} bookmarked=${bookmarked} alertState=${alertState}`);
  }

  // 7. Mobile viewport: no horizontal overflow on key routes.
  {
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const mp = await mobile.newPage();
    for (const path of ["", "explore/", "journeys/", "alerts/"]) {
      await mp.goto(`${BASE_URL}${path}`, { waitUntil: "domcontentloaded" });
      await mp.waitForTimeout(path === "" || path === "explore/" ? 4000 : 900);
      results.mobile[path || "/"] = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    }
    await mobile.close();
    log(`mobile overflow=${JSON.stringify(results.mobile)}`);
  }
} catch (error) {
  results.fatal = String(error?.stack ?? error);
  log(`fatal: ${results.fatal}`);
} finally {
  await browser.close();
}
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
