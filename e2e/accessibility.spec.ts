import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

const PAGES = [
  { path: "/", name: "dashboard" },
  { path: "/explore", name: "explore" },
  { path: "/journeys", name: "journeys" },
  { path: "/transit", name: "transit" },
  { path: "/transit/metro-m6", name: "transit-detail" },
  { path: "/traffic", name: "traffic" },
  { path: "/environment", name: "environment" },
  { path: "/weather", name: "weather" },
  { path: "/alerts", name: "alerts" },
  { path: "/nearby", name: "nearby" },
  { path: "/analytics", name: "analytics" },
  { path: "/my-city", name: "my-city" },
  { path: "/settings", name: "settings" },
  { path: "/sources", name: "sources" },
  { path: "/about", name: "about" },
];

for (const target of PAGES) {
  test(`accessibility: ${target.name} has no serious or critical axe violations`, async ({ page }) => {
    await page.goto(target.path, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForTimeout(target.path === "/explore" || target.path === "/" || target.path === "/nearby" ? 3000 : 900);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .exclude(".maplibregl-ctrl-attrib")
      .exclude(".maplibregl-ctrl-logo")
      .analyze();
    const blocking = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );
    const summary = blocking.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.slice(0, 6).map((node) => ({ target: node.target.join(" "), html: node.html })),
      help: violation.help,
    }));
    expect(summary, JSON.stringify(summary, null, 2)).toEqual([]);
  });
}

test("accessibility: skip link, keyboard search, dialog Escape, and focus return", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Skip to main content" });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();

  await page.keyboard.press("Control+k");
  const searchDialog = page.getByRole("dialog", { name: "City search" });
  await expect(searchDialog).toBeVisible();
  await expect(searchDialog.getByRole("searchbox", { name: "Search CityPulse" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(searchDialog).toBeHidden();

  await page.getByRole("button", { name: "Customize dashboard" }).click();
  const customize = page.getByRole("dialog", { name: "Customize your command center" });
  await expect(customize).toBeVisible();
  await expect(customize.getByRole("switch", { name: "Show Weather" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(customize).toBeHidden();
  await expect(page.getByRole("button", { name: "Customize dashboard" })).toBeFocused();
});
