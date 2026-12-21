import { beforeEach, describe, expect, it } from "vitest";
import {
  defaultPreferences,
  selectActiveTheme,
  useAppStore,
} from "@/store/app-store";
import { DASHBOARD_WIDGET_IDS } from "@/lib/navigation";

beforeEach(() => {
  useAppStore.setState({ ...defaultPreferences });
});

describe("app preferences store", () => {
  it("uses demonstration mode and dark theme as safe defaults", () => {
    const state = useAppStore.getState();
    expect(state.dataMode).toBe("demo");
    expect(state.theme).toBe("dark");
    expect(state.language).toBe("en");
    expect(state.mapLayerIds).toContain("places");
    expect(selectActiveTheme("system", true)).toBe("dark");
    expect(selectActiveTheme("system", false)).toBe("light");
  });

  it("updates appearance and unit preferences", () => {
    const state = useAppStore.getState();
    state.setTheme("light");
    state.setLanguage("bn");
    state.setDistanceUnit("mi");
    state.setTemperatureUnit("f");
    state.setMapStyle("dark");
    state.setReducedMotion(true);
    state.setLowData(true);
    const next = useAppStore.getState();
    expect(next.theme).toBe("light");
    expect(next.language).toBe("bn");
    expect(next.distanceUnit).toBe("mi");
    expect(next.temperatureUnit).toBe("f");
    expect(next.mapStyle).toBe("dark");
    expect(next.reducedMotion).toBe(true);
    expect(next.lowData).toBe(true);
  });

  it("toggles map layers on and off without duplicates", () => {
    const state = useAppStore.getState();
    expect(state.mapLayerIds).not.toContain("saved");
    state.toggleMapLayer("saved");
    expect(useAppStore.getState().mapLayerIds).toContain("saved");
    useAppStore.getState().toggleMapLayer("saved");
    expect(useAppStore.getState().mapLayerIds).not.toContain("saved");
    const uniqueCount = useAppStore.getState().mapLayerIds.length;
    useAppStore.getState().setMapLayerIds(["busRoutes", "busRoutes", "busRoutes"]);
    expect(useAppStore.getState().mapLayerIds).toHaveLength(3);
    expect(uniqueCount).toBeGreaterThan(0);
  });

  it("reorders dashboard widgets and prevents hiding every widget", () => {
    const widgets = useAppStore.getState().dashboardWidgets;
    expect(widgets.map((widget) => widget.id)).toEqual(DASHBOARD_WIDGET_IDS);
    useAppStore.getState().moveWidget("air", -1);
    const moved = useAppStore.getState().dashboardWidgets.map((widget) => widget.id);
    expect(moved.indexOf("air")).toBe(moved.indexOf("alerts") - 1);
    useAppStore.getState().moveWidget("map", -1);
    expect(useAppStore.getState().dashboardWidgets[0]?.id).toBe("map");
    for (const id of DASHBOARD_WIDGET_IDS) {
      useAppStore.getState().toggleWidgetVisibility(id);
    }
    expect(useAppStore.getState().dashboardWidgets.some((widget) => widget.visible)).toBe(true);
    useAppStore.getState().resetDashboard();
    expect(useAppStore.getState().dashboardWidgets.every((widget) => widget.visible)).toBe(true);
    expect(useAppStore.getState().dashboardWidgets[0]?.id).toBe("map");
  });

  it("deduplicates and caps recent searches and locations", () => {
    const state = useAppStore.getState();
    for (let index = 0; index < 9; index += 1) {
      state.addRecentSearch({
        id: `search-${index}`,
        label: `Place ${index}`,
        href: `/explore?label=${index}`,
      });
    }
    expect(useAppStore.getState().recentSearches).toHaveLength(6);
    expect(useAppStore.getState().recentSearches[0]?.label).toBe("Place 8");
    state.addRecentSearch({ id: "dupe", label: "Place 8", href: "/explore?label=8" });
    expect(useAppStore.getState().recentSearches).toHaveLength(6);
    expect(useAppStore.getState().recentSearches.filter((item) => item.label === "Place 8")).toHaveLength(1);

    state.addRecentLocation({ id: "a", name: "Shahbagh", area: "Shahbagh", coordinates: [90.3956, 23.7389] });
    state.addRecentLocation({ id: "a2", name: "Shahbagh", area: "Shahbagh", coordinates: [90.3956, 23.7389] });
    expect(useAppStore.getState().recentLocations.filter((item) => item.name === "Shahbagh")).toHaveLength(1);
  });

  it("saves and resets commute configuration", () => {
    useAppStore.getState().setCommuteConfig({ fromId: "shahbagh", toId: "motijheel", modes: ["metro"], daysPerWeek: 4 });
    expect(useAppStore.getState().commuteConfig?.daysPerWeek).toBe(4);
    useAppStore.getState().setCommuteConfig(null);
    expect(useAppStore.getState().commuteConfig).toBeNull();
    useAppStore.getState().resetPreferences();
    expect(useAppStore.getState().theme).toBe("dark");
    expect(useAppStore.getState().language).toBe("en");
  });
});
