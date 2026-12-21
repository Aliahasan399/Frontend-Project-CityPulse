import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});

await page.goto("http://localhost:3000/", { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: "Use available data" }).click();

await page.goto("http://localhost:3000/weather", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(5000);
const weather = {
  temp: await page.locator("span.font-display").filter({ hasText: "°C" }).first().textContent().catch(() => null),
  liveBadges: await page.getByText("Live", { exact: true }).count(),
  attribution: await page.getByText(/Open-Meteo.com/).count(),
  error: await page.getByText("Weather data could not be loaded").count(),
};

await page.goto("http://localhost:3000/environment", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(5000);
const air = {
  aqi: await page.locator("p.font-display").first().textContent().catch(() => null),
  station: await page.getByRole("heading", { level: 2 }).first().textContent().catch(() => null),
  error: await page.getByText("Air-quality data could not be loaded").count(),
  liveNote: await page.getByText(/modeled grid point/i).count(),
};

await page.goto("http://localhost:3000/nearby", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(800);
await page.getByRole("button", { name: "Pharmacies", exact: true }).click();
const findButton = page.getByRole("button", { name: "Find nearby" });
const hasFind = await findButton.count();
if (hasFind > 0) await findButton.click();
let nearby = { hasFind, error: false, count: 0 };
try {
  await page.waitForFunction(
    () => {
      const text = document.body.innerText;
      return text.includes("OpenStreetMap data via Overpass") || text.includes("OpenStreetMap data via Nominatim") || text.includes("Nearby places could not be loaded") || text.includes("No places found");
    },
    undefined,
    { timeout: 45000 },
  );
  nearby = {
    hasFind,
    error: (await page.getByText("Nearby places could not be loaded").count()) > 0,
    count: await page.locator('section[aria-label="Nearby list"] li button').count(),
    sourceNote:
      (await page.getByText(/OpenStreetMap data via/).count()) > 0
        ? (await page.getByText(/OpenStreetMap data via/).first().textContent())
        : null,
    sample: await page.locator('section[aria-label="Nearby list"] li button').first().textContent().catch(() => null),
  };
} catch {
  nearby = { hasFind, error: true, count: 0, sourceNote: false, sample: "timeout" };
}

console.log(JSON.stringify({ weather, air, nearby, errors }, null, 2));
await browser.close();
