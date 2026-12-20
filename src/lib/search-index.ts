import { GAZETTEER } from "@/data/gazetteer";
import { getDemoAlerts } from "@/data/demo/alerts";
import { DEMO_STOPS, getDemoTransitRoutes } from "@/data/demo/transit";
import type { DataMode } from "@/types/domain";

export type SearchEntryGroup = "place" | "alert" | "transit" | "section";

export interface SearchEntry {
  id: string;
  label: string;
  subtitle: string;
  href: string;
  group: SearchEntryGroup;
  keywords: string;
  coordinates?: [number, number];
  area?: string;
}

export function buildLocalSearchEntries(mode: DataMode): SearchEntry[] {
  const entries: SearchEntry[] = GAZETTEER.map((place) => ({
    id: `place-${place.id}`,
    label: place.name,
    subtitle: `${place.area} · Dhaka`,
    href: `/explore?lat=${place.coordinates[1]}&lng=${place.coordinates[0]}&label=${encodeURIComponent(place.name)}&area=${encodeURIComponent(place.area)}&kind=place`,
    group: "place",
    keywords: [place.name, place.nameBn ?? "", place.area, ...(place.aliases ?? [])].join(" "),
    coordinates: place.coordinates,
    area: place.area,
  }));

  if (mode === "demo") {
    for (const route of getDemoTransitRoutes()) {
      entries.push({
        id: `route-${route.id}`,
        label: `${route.code} · ${route.name}`,
        subtitle: `${route.mode === "metro" ? "Metro" : route.mode === "bus" ? "Bus" : "Train"} route · Demo`,
        href: `/transit/${route.id}`,
        group: "transit",
        keywords: [route.code, route.name, route.operator, route.summary].join(" "),
      });
    }
    for (const stop of DEMO_STOPS) {
      entries.push({
        id: `stop-${stop.id}`,
        label: stop.name,
        subtitle: `${stop.area} · Transit stop`,
        href: `/explore?lat=${stop.coordinates[1]}&lng=${stop.coordinates[0]}&label=${encodeURIComponent(stop.name)}&area=${encodeURIComponent(stop.area)}&kind=transit&selected=stop-${stop.id}`,
        group: "transit",
        keywords: [stop.name, stop.nameBn ?? "", stop.area, ...stop.modes].join(" "),
        coordinates: stop.coordinates,
        area: stop.area,
      });
    }
    for (const alert of getDemoAlerts()) {
      entries.push({
        id: `alert-${alert.id}`,
        label: alert.title,
        subtitle: `${alert.area} · City alert`,
        href: `/alerts?alert=${alert.id}`,
        group: "alert",
        keywords: [alert.title, alert.area, alert.category, alert.summary].join(" "),
        area: alert.area,
      });
    }
  }
  return entries;
}

export function filterSearchEntries(entries: SearchEntry[], query: string): SearchEntry[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];
  const tokens = normalized.split(/\s+/).filter(Boolean);
  return entries
    .filter((entry) => {
      const haystack = `${entry.label} ${entry.keywords}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    })
    .slice(0, 12);
}

export function groupSearchEntries(entries: SearchEntry[]): Record<SearchEntryGroup, SearchEntry[]> {
  return {
    place: entries.filter((entry) => entry.group === "place"),
    transit: entries.filter((entry) => entry.group === "transit"),
    alert: entries.filter((entry) => entry.group === "alert"),
    section: entries.filter((entry) => entry.group === "section"),
  };
}
