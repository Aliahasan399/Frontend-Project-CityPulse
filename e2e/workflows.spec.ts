import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";

const WEATHER_PAYLOAD = {
  latitude: 23.8103,
  longitude: 90.4125,
  timezone: "Asia/Dhaka",
  current: {
    time: "2026-12-20T09:30",
    temperature_2m: 21.4,
    relative_humidity_2m: 64,
    apparent_temperature: 20.9,
    precipitation: 0,
    weather_code: 2,
    wind_speed_10m: 8.5,
    wind_direction_10m: 310,
    visibility: 6400,
  },
  hourly: {
    time: [
      "2026-12-20T08:00",
      "2026-12-20T09:00",
      "2026-12-20T10:00",
      "2026-12-20T11:00",
    ],
    temperature_2m: [19.2, 20.4, 22.1, 23.4],
    precipitation_probability: [5, 10, 20, 30],
    weather_code: [1, 2, 2, 3],
  },
  daily: {
    time: ["2026-12-20", "2026-12-21"],
    weather_code: [2, 3],
    temperature_2m_max: [24.1, 23.2],
    temperature_2m_min: [13.0, 12.8],
    precipitation_probability_max: [30, 20],
    sunrise: ["2026-12-20T06:36", "2026-12-21T06:36"],
    sunset: ["2026-12-20T17:16", "2026-12-21T17:16"],
  },
};

const AIR_PAYLOAD = {
  latitude: 23.8103,
  longitude: 90.4125,
  timezone: "Asia/Dhaka",
  current: {
    time: "2026-12-20T09:00",
    us_aqi: 154,
    pm2_5: 60.2,
    pm10: 95.1,
    carbon_monoxide: 710,
    nitrogen_dioxide: 28,
    sulphur_dioxide: 7,
    ozone: 51,
  },
  hourly: {
    time: ["2026-12-20T08:00", "2026-12-20T09:00", "2026-12-20T10:00"],
    us_aqi: [150, 154, 156],
    pm2_5: [58, 60.2, 62],
    pm10: [92, 95.1, 97],
  },
};

test("dashboard widgets can be hidden, persist across reloads, and reset", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Dhaka");
  await page.getByRole("button", { name: "Customize dashboard" }).click();
  const dialog = page.getByRole("dialog", { name: "Customize your command center" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("switch", { name: "Show Weather" }).click();
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Weather", exact: true })).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Dhaka");
  await page.waitForTimeout(1200);
  await expect(page.getByRole("heading", { level: 2, name: "Weather", exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: "Customize dashboard" }).click();
  const secondDialog = page.getByRole("dialog", { name: "Customize your command center" });
  await secondDialog.getByRole("button", { name: "Reset", exact: true }).click();
  await secondDialog.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Weather", exact: true })).toBeVisible();
});

test("theme and language persist across reloads", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.getByTestId("theme-toggle").click();
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.getByTestId("language-toggle").click();
  await expect(html).toHaveAttribute("lang", "bn");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("ঢাকা");

  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(html).toHaveAttribute("lang", "bn");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("ঢাকা");

  await page.getByTestId("language-toggle").click();
  await expect(html).toHaveAttribute("lang", "en");
  await page.getByTestId("theme-toggle").click();
  await expect(html).toHaveAttribute("data-theme", "dark");
});

test("global search opens a gazetteer place in Explore, with map and list views", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("global-search-trigger").click();
  const dialog = page.getByRole("dialog", { name: "City search" });
  await expect(dialog).toBeVisible();
  const search = dialog.getByRole("searchbox", { name: "Search CityPulse" });
  await search.fill("Shahbagh");
  await dialog.getByRole("button", { name: /^Shahbagh/ }).first().click();

  await expect(page).toHaveURL(/\/explore\?.*label=Shahbagh/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Explore Dhaka");
  await expect(page.getByRole("heading", { level: 3, name: "Shahbagh" })).toBeVisible();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible({ timeout: 15_000 });

  await page.getByRole("radio", { name: /List/ }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Visible features" })).toBeVisible();
  await page.getByLabel("Filter the visible list").fill("Airport");
  await expect(page.getByRole("button", { name: /Airport/ }).first()).toBeVisible();
});

test("explore layer toggles work and live mode marks demo layers unavailable", async ({ page }) => {
  await page.goto("/explore");
  const busRoutes = page.getByRole("switch", { name: /^Bus routes:/ });
  await expect(busRoutes).toHaveAttribute("aria-checked", "false");
  await busRoutes.click();
  await expect(busRoutes).toHaveAttribute("aria-checked", "true");

  await page.getByRole("button", { name: "Use available data" }).click();
  await expect(page.getByRole("switch", { name: /^Traffic conditions:/ })).toBeDisabled();
  await expect(page.getByRole("switch", { name: /^Reference places:/ })).toBeEnabled();

  await page.goto("/traffic");
  await expect(page.getByText("No live traffic feed is connected")).toBeVisible();
  await page.locator("#main-content").getByRole("button", { name: "Open demonstration mode" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Congestion map" })).toBeVisible();
});

test("journey planner saves a journey and a private note that persists", async ({ page }) => {
  await page.goto("/journeys?from=uttara-north&to=motijheel&time=09:00&pref=fastest&modes=walk,cycle,bus,metro,train,car");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Journey planner");
  await expect(page.getByRole("heading", { level: 2, name: "Journey options" })).toBeVisible();
  await expect(page.getByRole("button", { name: /M6 direct/ }).first()).toBeVisible();
  await page.getByRole("button", { name: /^Car Car\b/ }).click();
  await expect(page.getByRole("heading", { level: 2, name: /Step by step/ })).toContainText("Car");
  await page.getByRole("button", { name: "Save journey" }).click();
  await expect(page.getByText("Journey saved to My City on this device")).toBeVisible();

  await page.goto("/my-city");
  await expect(page.getByRole("heading", { level: 3, name: /Uttara North → Motijheel/ })).toBeVisible();
  const note = "Meet at the station exit; add ten minutes if it rains.";
  const noteField = page.getByLabel("Journey note (saved locally)");
  await noteField.fill(note);
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText("Note saved on this device")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Journey note (saved locally)")).toHaveValue(note);
});

test("alerts can be bookmarked and a local report can be saved, reloaded, and deleted", async ({ page }) => {
  await page.goto("/alerts");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Incident & alert center");
  await page.getByRole("button", { name: /^Save alert:/ }).first().click();
  await expect(page.getByText("Alert saved to My City")).toBeVisible();

  await page.getByLabel("Category", { exact: true }).selectOption("accident");
  await page.getByLabel("When did it happen?").fill("2026-12-20T10:30");
  await page.getByLabel("Location", { exact: true }).fill("Shahbagh");
  const description = "Broken signal near the crossing; traffic is moving slowly.";
  await page.getByLabel("What happened?").fill(description);
  await page.getByRole("button", { name: "Save report on this device" }).click();
  await expect(page.getByText("Report saved locally on this device")).toBeVisible();
  await expect(page.getByText(description)).toBeVisible();

  await page.reload();
  await expect(page.getByText(description)).toBeVisible();
  await page.getByRole("button", { name: "Delete local report" }).click();
  await expect(page.getByText("Local report deleted")).toBeVisible();
  await expect(page.getByText(description)).toHaveCount(0);
});

test("environment station selector updates the view and URL", async ({ page }) => {
  await page.goto("/environment");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Air & environment");
  await expect(page.getByRole("heading", { level: 2, name: "Agargaon" })).toBeVisible();
  await page.getByLabel("Monitoring location").selectOption("farmgate");
  await expect(page).toHaveURL(/station=farmgate/);
  await expect(page.getByRole("heading", { level: 2, name: "Farmgate" })).toBeVisible();
  await page.getByRole("radio", { name: "PM2.5" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Pollutant detail" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Open in analytics lab/ })).toBeVisible();
});

test("analytics changes metrics and exports CSV, JSON, and a Markdown summary", async ({ page }) => {
  await page.goto("/analytics?metric=aqi&area=agargaon&range=7d&chart=area");
  await expect(page.getByRole("heading", { level: 2, name: /Air quality — US AQI — Agargaon/ })).toBeVisible();

  const csvDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const csvDownload = await csvDownloadPromise;
  expect(csvDownload.suggestedFilename()).toBe("citypulse-air-quality-us-aqi-agargaon-7d.csv");
  const csvPath = await csvDownload.path();
  expect(csvPath).not.toBeNull();
  const csv = readFileSync(csvPath as string, "utf8");
  expect(csv).toContain("time_or_category,value_US AQI");
  expect(csv.split("\r\n").filter(Boolean)).toHaveLength(169);

  const jsonDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export JSON" }).click();
  const jsonDownload = await jsonDownloadPromise;
  const jsonPath = await jsonDownload.path();
  const json = JSON.parse(readFileSync(jsonPath as string, "utf8")) as {
    dataMode: string;
    rows: unknown[];
    summary: { count: number; maximum: number | null };
    provider: string;
  };
  expect(json.dataMode).toBe("demo");
  expect(json.rows).toHaveLength(168);
  expect(json.summary.count).toBe(168);
  expect(json.summary.maximum).not.toBeNull();
  expect(json.provider).toContain("CityPulse");

  const mdDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download summary (.md)" }).click();
  const mdDownload = await mdDownloadPromise;
  const mdPath = await mdDownload.path();
  const markdown = readFileSync(mdPath as string, "utf8");
  expect(markdown).toContain("# CityPulse analytics summary");
  expect(markdown).toContain("**Data mode:** Demonstration (simulated)");

  await page.getByLabel("Metric").selectOption("traffic-index");
  await expect(page).toHaveURL(/metric=traffic-index/);
  await expect(page.getByRole("heading", { level: 2, name: /Congestion index — Citywide average/ })).toBeVisible();
  await page.getByRole("radio", { name: /Table/ }).click();
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Time / category" })).toBeVisible();
});

test("live mode uses Open-Meteo data and surfaces provider failures instead of demo values", async ({ page }) => {
  await page.route("https://api.open-meteo.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(WEATHER_PAYLOAD) }),
  );
  await page.route("https://air-quality-api.open-meteo.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(AIR_PAYLOAD) }),
  );

  await page.goto("/");
  await page.getByRole("button", { name: "Use available data" }).click();
  await page.goto("/weather");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Weather & daily conditions");
  await expect(page.getByText("21°C").first()).toBeVisible();
  await expect(page.getByText("Live", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Weather data by Open-Meteo.com").first()).toBeVisible();

  await page.unroute("https://air-quality-api.open-meteo.com/**");
  await page.route("https://air-quality-api.open-meteo.com/**", (route) =>
    route.fulfill({ status: 500, contentType: "application/json", body: "{}" }),
  );
  await page.goto("/environment");
  await expect(page.getByText("Air-quality data could not be loaded")).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Seven-day history" })).toHaveCount(0);
});

test("nearby demo search filters categories, saves a place, and switches views", async ({ page }) => {
  await page.goto("/nearby");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nearby essential services");
  await expect(page.getByRole("heading", { level: 2, name: "Nearby list" })).toBeVisible();
  await page.getByRole("button", { name: "Pharmacies", exact: true }).click();
  await page.getByRole("button", { name: /Apon Pharmacy, Shahbagh/ }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Apon Pharmacy, Shahbagh" })).toBeVisible();
  await page.getByRole("button", { name: "Save place" }).click();
  await expect(page.getByText("Saved to My City on this device")).toBeVisible();
  const directions = page.getByRole("link", { name: "Directions in OpenStreetMap" });
  await expect(directions).toHaveAttribute("href", /openstreetmap\.org\/directions/);
  await expect(directions).toHaveAttribute("target", "_blank");

  await page.getByRole("radio", { name: /List/ }).click();
  await expect(page.getByRole("region", { name: "Nearby services map" })).toBeHidden();
  await page.getByRole("radio", { name: /Map/ }).click();
  await expect(page.getByRole("region", { name: "Nearby services map" })).toBeVisible();
});

test("saved commute reaches the dashboard and deleting local data clears it", async ({ page }) => {
  await page.goto("/my-city");
  await expect(page.getByRole("heading", { level: 2, name: "Regular commute comparison" })).toBeVisible();
  await page.getByLabel("Commute days per week").selectOption("3");
  await page.getByRole("button", { name: "Save as my commute" }).click();
  await expect(page.getByText("Regular commute saved on this device")).toBeVisible();
  await page.reload();
  await expect(page.getByText("This is your saved commute.")).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: "Your commute" })).toBeVisible();
  await expect(page.getByText("Uttara North → Motijheel").first()).toBeVisible();

  await page.goto("/settings");
  await page.getByRole("button", { name: "Delete all local data" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete all local CityPulse data?" });
  await dialog.getByRole("button", { name: "Delete everything on this device" }).click();
  await expect(page.getByText("All local CityPulse data was deleted from this device")).toBeVisible();
  const stored = await page.evaluate(() => {
    const raw = window.localStorage.getItem("citypulse-preferences");
    if (!raw) return null;
    return (JSON.parse(raw) as { state?: { commuteConfig?: unknown } }).state?.commuteConfig ?? null;
  });
  expect(stored).toBeNull();
  await page.goto("/my-city");
  await expect(page.getByText("Draft changes are shown below.")).toBeVisible();
});
