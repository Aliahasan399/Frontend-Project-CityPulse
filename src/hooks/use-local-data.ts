"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { createLocalId, getDb } from "@/lib/db";
import { PREFERENCES_STORAGE_KEY, useAppStore, type AppPreferences } from "@/store/app-store";
import type {
  Coordinates,
  DismissedAlertRecord,
  FavoriteRecord,
  LocalReport,
  SavedJourney,
  SavedPlace,
} from "@/types/domain";

export function useSavedPlaces(): SavedPlace[] {
  return (
    useLiveQuery(async () => {
      const rows = await getDb().savedPlaces.toArray();
      return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }, []) ?? []
  );
}

export function useSavedJourneys(): SavedJourney[] {
  return (
    useLiveQuery(async () => {
      const rows = await getDb().savedJourneys.toArray();
      return rows.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
    }, []) ?? []
  );
}

export function useLocalReports(): LocalReport[] {
  return (
    useLiveQuery(async () => {
      const rows = await getDb().reports.toArray();
      return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }, []) ?? []
  );
}

export function useFavorites(kind?: FavoriteRecord["kind"]): FavoriteRecord[] {
  return (
    useLiveQuery(async () => {
      const rows = kind
        ? await getDb().favorites.where("kind").equals(kind).toArray()
        : await getDb().favorites.toArray();
      return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }, [kind]) ?? []
  );
}

export function useDismissedAlerts(): DismissedAlertRecord[] {
  return useLiveQuery(() => getDb().dismissedAlerts.toArray(), []) ?? [];
}

export async function addSavedPlace(input: {
  name: string;
  area: string;
  coordinates: Coordinates;
  category?: SavedPlace["category"];
}): Promise<SavedPlace> {
  const record: SavedPlace = {
    id: createLocalId("place"),
    name: input.name,
    area: input.area,
    coordinates: input.coordinates,
    category: input.category ?? "favorite",
    createdAt: new Date().toISOString(),
  };
  await getDb().savedPlaces.put(record);
  return record;
}

export async function updateSavedPlaceCategory(
  id: string,
  category: SavedPlace["category"],
): Promise<void> {
  const db = getDb();
  await db.savedPlaces.update(id, { category });
  if (category === "home" || category === "work") {
    const others = await db.savedPlaces.where("category").equals(category).toArray();
    await Promise.all(
      others
        .filter((place) => place.id !== id)
        .map((place) => db.savedPlaces.update(place.id, { category: "favorite" })),
    );
  }
}

export async function deleteSavedPlace(id: string): Promise<void> {
  await getDb().savedPlaces.delete(id);
}

export async function saveJourney(journey: SavedJourney): Promise<void> {
  await getDb().savedJourneys.put(journey);
}

export async function updateJourneyNote(id: string, note: string): Promise<void> {
  await getDb().savedJourneys.update(id, { note });
}

export async function deleteSavedJourney(id: string): Promise<void> {
  await getDb().savedJourneys.delete(id);
}

export async function addLocalReport(
  input: Omit<LocalReport, "id" | "createdAt">,
): Promise<LocalReport> {
  const record: LocalReport = {
    ...input,
    id: createLocalId("report"),
    createdAt: new Date().toISOString(),
  };
  await getDb().reports.put(record);
  return record;
}

export async function deleteLocalReport(id: string): Promise<void> {
  await getDb().reports.delete(id);
}

export async function toggleFavorite(
  kind: FavoriteRecord["kind"],
  entityId: string,
): Promise<boolean> {
  const db = getDb();
  const key = `${kind}:${entityId}`;
  const existing = await db.favorites.get(key);
  if (existing) {
    await db.favorites.delete(key);
    return false;
  }
  const record: FavoriteRecord = {
    key,
    kind,
    entityId,
    createdAt: new Date().toISOString(),
  };
  await db.favorites.put(record);
  return true;
}

export async function dismissAlert(id: string): Promise<void> {
  await getDb().dismissedAlerts.put({ id, dismissedAt: new Date().toISOString() });
}

export async function restoreAlert(id: string): Promise<void> {
  await getDb().dismissedAlerts.delete(id);
}

export async function restoreAllAlerts(): Promise<void> {
  await getDb().dismissedAlerts.clear();
}

export interface LocalDataExport {
  exportedAt: string;
  schemaVersion: 1;
  preferences: AppPreferences;
  savedPlaces: SavedPlace[];
  savedJourneys: SavedJourney[];
  reports: LocalReport[];
  favorites: FavoriteRecord[];
  dismissedAlerts: DismissedAlertRecord[];
}

export async function exportLocalData(): Promise<LocalDataExport> {
  const db = getDb();
  const [savedPlaces, savedJourneys, reports, favorites, dismissedAlerts] = await Promise.all([
    db.savedPlaces.toArray(),
    db.savedJourneys.toArray(),
    db.reports.toArray(),
    db.favorites.toArray(),
    db.dismissedAlerts.toArray(),
  ]);
  const state = useAppStore.getState();
  return {
    exportedAt: new Date().toISOString(),
    schemaVersion: 1,
    preferences: {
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
    },
    savedPlaces,
    savedJourneys,
    reports,
    favorites,
    dismissedAlerts,
  };
}

export async function clearAllLocalData(): Promise<void> {
  const db = getDb();
  await db.transaction(
    "rw",
    [db.savedPlaces, db.savedJourneys, db.reports, db.favorites, db.dismissedAlerts],
    async () => {
      await Promise.all([
        db.savedPlaces.clear(),
        db.savedJourneys.clear(),
        db.reports.clear(),
        db.favorites.clear(),
        db.dismissedAlerts.clear(),
      ]);
    },
  );
  useAppStore.getState().resetPreferences();
  try {
    window.localStorage.removeItem(PREFERENCES_STORAGE_KEY);
  } catch {
    // Storage can be unavailable in locked-down browser contexts.
  }
}
