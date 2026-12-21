import { test, expect } from "@playwright/test";

const ROUTES = [
  { path: "/", heading: /Dhaka\./ },
  { path: "/explore", heading: "Explore Dhaka" },
  { path: "/journeys", heading: "Journey planner" },
  { path: "/transit", heading: "Public transport" },
  { path: "/transit/metro-m6", heading: /MRT Line 6/ },
  { path: "/traffic", heading: "Traffic intelligence" },
  { path: "/environment", heading: "Air & environment" },
  { path: "/weather", heading: "Weather & daily conditions" },
  { path: "/alerts", heading: "Incident & alert center" },
  { path: "/nearby", heading: "Nearby essential services" },
  { path: "/analytics", heading: "Analytics lab" },
  { path: "/my-city", heading: "My City" },
  { path: "/settings", heading: "Settings" },
  { path: "/sources", heading: "Data sources & transparency" },
  { path: "/about", heading: "About CityPulse" },
];

for (const route of ROUTES) {
  test(`smoke: ${route.path} renders without console errors or horizontal overflow`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`console: ${message.text()}`);
    });
    const response = await page.goto(route.path, { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(route.heading, { timeout: 15_000 });
    if (route.path === "/explore" || route.path === "/" || route.path === "/nearby" || route.path === "/traffic" || route.path === "/environment") {
      await page.waitForTimeout(3500);
    } else {
      await page.waitForTimeout(700);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, "page should not scroll horizontally").toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}

test("not-found page is helpful and navigable", async ({ page }) => {
  const response = await page.goto("/this-route-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("doesn't appear on our map");
  await page.getByRole("link", { name: "Back to command center" }).click();
  await expect(page).toHaveURL("/");
});

test("manifest and offline page are served", async ({ request }) => {
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  const body = (await manifest.json()) as { name: string; display: string; icons: Array<{ sizes: string }> };
  expect(body.name).toContain("CityPulse");
  expect(body.display).toBe("standalone");
  expect(body.icons.some((icon) => icon.sizes === "512x512")).toBe(true);
  const offline = await request.get("/offline.html");
  expect(offline.ok()).toBe(true);
  expect(await offline.text()).toContain("You're offline");
});
