import Dexie, { type Table } from "dexie";
import type {
  DismissedAlertRecord,
  FavoriteRecord,
  LocalReport,
  SavedJourney,
  SavedPlace,
} from "@/types/domain";

export class CityPulseDatabase extends Dexie {
  savedPlaces!: Table<SavedPlace, string>;
  savedJourneys!: Table<SavedJourney, string>;
  reports!: Table<LocalReport, string>;
  favorites!: Table<FavoriteRecord, string>;
  dismissedAlerts!: Table<DismissedAlertRecord, string>;

  constructor() {
    super("citypulse-local");
    this.version(1).stores({
      savedPlaces: "id, category, createdAt",
      savedJourneys: "id, savedAt",
      reports: "id, createdAt",
      favorites: "key, kind, entityId",
      dismissedAlerts: "id",
    });
  }
}

let instance: CityPulseDatabase | null = null;

export function getDb(): CityPulseDatabase {
  if (!instance) instance = new CityPulseDatabase();
  return instance;
}

export function createLocalId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
