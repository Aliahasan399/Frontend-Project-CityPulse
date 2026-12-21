import { describe, expect, it } from "vitest";
import { getDemoAlerts } from "@/data/demo/alerts";
import { getDemoTransitRoutes, getStopsForRoute, DEMO_STOPS } from "@/data/demo/transit";
import { getDemoPlaces } from "@/data/demo/nearby";
import { GAZETTEER, searchGazetteer } from "@/data/gazetteer";
import { DATA_SOURCES } from "@/data/sources";
import { buildLocalSearchEntries, filterSearchEntries } from "@/lib/search-index";
import { getPlaceCategoryMeta, PLACE_CATEGORIES } from "@/lib/places";

const NOW = new Date("2026-12-20T06:00:00.000Z");

describe("demo datasets", () => {
  it("creates stable alert ids with timestamps relative to now", () => {
    const alerts = getDemoAlerts(NOW);
    expect(alerts).toHaveLength(10);
    expect(new Set(alerts.map((alert) => alert.id)).size).toBe(alerts.length);
    expect(alerts.every((alert) => alert.isDemo && alert.meta.status === "simulated")).toBe(true);
    const first = alerts.find((alert) => alert.id === "alert-shahbagh-signal");
    expect(first?.updatedAt).toBe(new Date(NOW.getTime() - 9 * 60_000).toISOString());
    expect(alerts.every((alert) => new Date(alert.updatedAt) <= NOW)).toBe(true);
  });

  it("models transit routes with valid stops and unique ids", () => {
    const routes = getDemoTransitRoutes(NOW);
    expect(routes).toHaveLength(6);
    expect(new Set(routes.map((route) => route.id)).size).toBe(routes.length);
    const metro = routes.find((route) => route.id === "metro-m6");
    expect(metro?.mode).toBe("metro");
    expect(metro?.stopIds).toHaveLength(16);
    expect(getStopsForRoute(metro!).every((stop) => stop.modes.includes("metro"))).toBe(true);
    const knownStopIds = new Set(DEMO_STOPS.map((stop) => stop.id));
    for (const route of routes) {
      expect(route.isDemo).toBe(true);
      expect(route.stopIds.length).toBeGreaterThanOrEqual(4);
      expect(route.stopIds.every((id) => knownStopIds.has(id))).toBe(true);
      expect(route.headwayMinutes).toBeGreaterThan(0);
    }
  });

  it("provides demo places for every service category", () => {
    for (const category of PLACE_CATEGORIES) {
      const places = getDemoPlaces(category.id);
      expect(places.length).toBeGreaterThan(0);
      expect(places.every((place) => place.category === category.id && place.source === "demo")).toBe(true);
    }
    expect(getPlaceCategoryMeta("hospital").osmFilter).toContain("hospital");
  });

  it("registers every data source with complete transparency metadata", () => {
    expect(DATA_SOURCES.length).toBeGreaterThanOrEqual(13);
    for (const source of DATA_SOURCES) {
      expect(source.id).toBeTruthy();
      expect(source.provider).toBeTruthy();
      expect(source.dataset).toBeTruthy();
      expect(source.sourceUrl).toMatch(/^https:\/\//);
      expect(source.license).toBeTruthy();
      expect(source.attribution).toBeTruthy();
      expect(["live", "delayed", "scheduled", "historical", "estimated", "simulated", "unavailable"]).toContain(source.status);
    }
    expect(DATA_SOURCES.filter((source) => source.status === "simulated").length).toBeGreaterThanOrEqual(6);
  });

  it("searches the Dhaka gazetteer by name, alias, and area", () => {
    expect(GAZETTEER.length).toBeGreaterThanOrEqual(25);
    expect(searchGazetteer("shahbag").some((place) => place.id === "shahbagh")).toBe(true);
    expect(searchGazetteer("biman").some((place) => place.id === "airport")).toBe(true);
    expect(searchGazetteer("dhanmondi").length).toBeGreaterThanOrEqual(2);
  });

  it("builds a mode-aware local search index", () => {
    const demoEntries = buildLocalSearchEntries("demo");
    expect(demoEntries.some((entry) => entry.group === "alert")).toBe(true);
    expect(demoEntries.some((entry) => entry.group === "transit")).toBe(true);
    expect(demoEntries.some((entry) => entry.href.startsWith("/explore?"))).toBe(true);
    const liveEntries = buildLocalSearchEntries("live");
    expect(liveEntries.some((entry) => entry.group === "alert")).toBe(false);
    expect(liveEntries.some((entry) => entry.group === "transit")).toBe(false);
    expect(filterSearchEntries(demoEntries, "shahbagh").length).toBeGreaterThan(0);
    expect(filterSearchEntries(demoEntries, "")).toEqual([]);
  });
});
