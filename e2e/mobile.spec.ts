import { test, expect } from "@playwright/test";

test.describe("mobile layout", () => {
  test("bottom navigation, more sheet, and mobile sections work", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Dhaka");
    const bottomNav = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(bottomNav).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Command center" })).toBeVisible();
    await bottomNav.getByRole("button", { name: "More" }).click();
    const dialog = page.getByRole("dialog", { name: "All CityPulse sections" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: /^Settings/ }).first()).toBeVisible();
    await dialog.getByRole("link", { name: /Air & environment/ }).click();
    await expect(page).toHaveURL(/\/environment$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Air & environment");
    await expect(dialog).toBeHidden();
  });

  test("mobile explore search, list selection, and bottom sheet", async ({ page }) => {
    await page.goto("/explore");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Explore Dhaka");
    const search = page.getByRole("combobox", { name: "Search locations in Dhaka" });
    await search.fill("Farmgate");
    await page.getByRole("listbox", { name: "Search locations in Dhaka" }).getByRole("button", { name: /Farmgate/ }).first().click();
    await expect(page.getByRole("heading", { level: 3, name: "Farmgate" }).first()).toBeVisible();

    await page.getByRole("radio", { name: /List/ }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Visible features" })).toBeVisible();
    await page.getByRole("button", { name: /^Dhanmondi 27/ }).first().click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("heading", { level: 3 })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
  });

  test("mobile alerts filters and local report form remain usable", async ({ page }) => {
    await page.goto("/alerts");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Incident & alert center");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.getByRole("button", { name: "View details" }).first().click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("heading", { level: 2, name: "Create a local report" })).toBeVisible();
    await expect(page.getByText("Saved on this device. This report has not been submitted to public authorities or shared with other users.")).toBeVisible();
  });
});
