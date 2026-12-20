"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DASHBOARD_WIDGET_IDS,
  DEFAULT_DASHBOARD_WIDGETS,
  DEMO_MAP_LAYERS,
} from "@/lib/navigation";
import type {
  CityId,
  CommuteConfig,
  DashboardWidgetId,
  DashboardWidgetPreference,
  DataMode,
  DistanceUnit,
  MapLayerId,
  MapStyleId,
  RecentLocation,
  RecentSearch,
  TemperatureUnit,
} from "@/types/domain";
import type { Language } from "@/i18n/dictionaries";

export type ThemePreference = "dark" | "light" | "system";

export interface AppPreferences {
  theme: ThemePreference;
  language: Language;
  distanceUnit: DistanceUnit;
  temperatureUnit: TemperatureUnit;
  dataMode: DataMode;
  defaultCityId: CityId;
  mapStyle: MapStyleId;
  reducedMotion: boolean;
  lowData: boolean;
  dashboardWidgets: DashboardWidgetPreference[];
  dashboardCompact: boolean;
  mapLayerIds: MapLayerId[];
  recentSearches: RecentSearch[];
  recentLocations: RecentLocation[];
  commuteConfig: CommuteConfig | null;
}

interface AppActions {
  setTheme: (theme: ThemePreference) => void;
  setLanguage: (language: Language) => void;
  setDataMode: (mode: DataMode) => void;
  setDistanceUnit: (unit: DistanceUnit) => void;
  setTemperatureUnit: (unit: TemperatureUnit) => void;
  setMapStyle: (style: MapStyleId) => void;
  setReducedMotion: (value: boolean) => void;
  setLowData: (value: boolean) => void;
  setMapLayerIds: (layers: MapLayerId[]) => void;
  toggleMapLayer: (layer: MapLayerId) => void;
  toggleWidgetVisibility: (id: DashboardWidgetId) => void;
  moveWidget: (id: DashboardWidgetId, direction: -1 | 1) => void;
  setDashboardCompact: (value: boolean) => void;
  resetDashboard: () => void;
  addRecentSearch: (entry: Omit<RecentSearch, "at">) => void;
  addRecentLocation: (entry: Omit<RecentLocation, "at">) => void;
  setCommuteConfig: (config: CommuteConfig | null) => void;
  resetPreferences: () => void;
}

export type AppState = AppPreferences & AppActions;

export const PREFERENCES_STORAGE_KEY = "citypulse-preferences";

export const defaultPreferences: AppPreferences = {
  theme: "dark",
  language: "en",
  distanceUnit: "km",
  temperatureUnit: "c",
  dataMode: "demo",
  defaultCityId: "dhaka",
  mapStyle: "liberty",
  reducedMotion: false,
  lowData: false,
  dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS,
  dashboardCompact: false,
  mapLayerIds: DEMO_MAP_LAYERS,
  recentSearches: [],
  recentLocations: [],
  commuteConfig: null,
};

function normalizeWidgets(
  stored: DashboardWidgetPreference[] | undefined,
): DashboardWidgetPreference[] {
  if (!Array.isArray(stored)) return DEFAULT_DASHBOARD_WIDGETS;
  const known = new Set<DashboardWidgetId>(DASHBOARD_WIDGET_IDS);
  const seen = new Set<DashboardWidgetId>();
  const ordered: DashboardWidgetPreference[] = [];
  for (const item of stored) {
    if (item && known.has(item.id) && !seen.has(item.id)) {
      seen.add(item.id);
      ordered.push({ id: item.id, visible: Boolean(item.visible) });
    }
  }
  for (const id of DASHBOARD_WIDGET_IDS) {
    if (!seen.has(id)) ordered.push({ id, visible: true });
  }
  return ordered;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...defaultPreferences,
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      setDataMode: (dataMode) => set({ dataMode }),
      setDistanceUnit: (distanceUnit) => set({ distanceUnit }),
      setTemperatureUnit: (temperatureUnit) => set({ temperatureUnit }),
      setMapStyle: (mapStyle) => set({ mapStyle }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setLowData: (lowData) => set({ lowData }),
      setMapLayerIds: (mapLayerIds) => set({ mapLayerIds }),
      toggleMapLayer: (layer) =>
        set((state) => ({
          mapLayerIds: state.mapLayerIds.includes(layer)
            ? state.mapLayerIds.filter((item) => item !== layer)
            : [...state.mapLayerIds, layer],
        })),
      toggleWidgetVisibility: (id) =>
        set((state) => {
          const next = state.dashboardWidgets.map((widget) =>
            widget.id === id ? { ...widget, visible: !widget.visible } : widget,
          );
          if (next.every((widget) => !widget.visible)) return state;
          return { dashboardWidgets: next };
        }),
      moveWidget: (id, direction) =>
        set((state) => {
          const widgets = [...state.dashboardWidgets];
          const index = widgets.findIndex((widget) => widget.id === id);
          const target = index + direction;
          if (index < 0 || target < 0 || target >= widgets.length) {
            return state;
          }
          const [item] = widgets.splice(index, 1);
          if (!item) return state;
          widgets.splice(target, 0, item);
          return { dashboardWidgets: widgets };
        }),
      setDashboardCompact: (dashboardCompact) => set({ dashboardCompact }),
      resetDashboard: () =>
        set({
          dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS,
          dashboardCompact: false,
        }),
      addRecentSearch: (entry) =>
        set((state) => {
          const next = [
            { ...entry, at: Date.now() },
            ...state.recentSearches.filter(
              (item) => !(item.href === entry.href && item.label === entry.label),
            ),
          ].slice(0, 6);
          return { recentSearches: next };
        }),
      addRecentLocation: (entry) =>
        set((state) => {
          const next = [
            { ...entry, at: Date.now() },
            ...state.recentLocations.filter(
              (item) =>
                item.name !== entry.name ||
                Math.abs(item.coordinates[0] - entry.coordinates[0]) > 0.0005 ||
                Math.abs(item.coordinates[1] - entry.coordinates[1]) > 0.0005,
            ),
          ].slice(0, 6);
          return { recentLocations: next };
        }),
      setCommuteConfig: (commuteConfig) => set({ commuteConfig }),
      resetPreferences: () => set({ ...defaultPreferences }),
    }),
    {
      name: PREFERENCES_STORAGE_KEY,
      version: 1,
      skipHydration: true,
      partialize: (state): AppPreferences => ({
        theme: state.theme,
        language: state.language,
        distanceUnit: state.distanceUnit,
        temperatureUnit: state.temperatureUnit,
        dataMode: state.dataMode,
        defaultCityId: state.defaultCityId,
        mapStyle: state.mapStyle,
        reducedMotion: state.reducedMotion,
        lowData: state.lowData,
        dashboardWidgets: state.dashboardWidgets,
        dashboardCompact: state.dashboardCompact,
        mapLayerIds: state.mapLayerIds,
        recentSearches: state.recentSearches,
        recentLocations: state.recentLocations,
        commuteConfig: state.commuteConfig,
      }),
      merge: (persisted, current) => {
        const stored = (persisted ?? {}) as Partial<AppPreferences>;
        return {
          ...current,
          ...stored,
          defaultCityId: "dhaka",
          dashboardWidgets: normalizeWidgets(stored.dashboardWidgets),
          mapLayerIds: Array.isArray(stored.mapLayerIds)
            ? stored.mapLayerIds
            : DEMO_MAP_LAYERS,
          recentSearches: Array.isArray(stored.recentSearches)
            ? stored.recentSearches
            : [],
          recentLocations: Array.isArray(stored.recentLocations)
            ? stored.recentLocations
            : [],
          commuteConfig: stored.commuteConfig ?? null,
        };
      },
    },
  ),
);

export function selectActiveTheme(
  theme: ThemePreference,
  systemPrefersDark: boolean,
): "dark" | "light" {
  if (theme === "system") return systemPrefersDark ? "dark" : "light";
  return theme;
}
