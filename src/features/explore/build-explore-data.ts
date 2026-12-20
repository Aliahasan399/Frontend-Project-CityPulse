import type {
  Coordinates,
  DataMode,
  SavedPlace,
} from "@/types/domain";
import type { MapLine, MapPoint } from "@/components/map/map-types";
import { GAZETTEER } from "@/data/gazetteer";
import { getDemoAlerts } from "@/data/demo/alerts";
import {
  getDemoAirQualitySnapshot,
  getDemoAirQualityStations,
} from "@/data/demo/air-quality";
import { getDemoPlaces } from "@/data/demo/nearby";
import { getDemoTrafficCorridors, currentDhakaHour } from "@/data/demo/traffic";
import {
  DEMO_STOPS,
  getDemoTransitRoutes,
  getStopsForRoute,
} from "@/data/demo/transit";
import { getAqiCategory } from "@/lib/air-quality";
import { getPlaceCategoryMeta } from "@/lib/places";
import { readingFromCorridor } from "@/lib/traffic";
import type { TrafficSeverity } from "@/types/domain";

export const FOCUS_POINT_ID = "focus-location";

export interface FocusLocation {
  label: string;
  area: string;
  coordinates: Coordinates;
  kind: "external" | "reference" | "local";
  typeLabel?: string;
}

export const SEVERITY_COLORS: Record<TrafficSeverity, string> = {
  low: "#3FB68B",
  moderate: "#F5B544",
  heavy: "#F08A4B",
  severe: "#EF6A6A",
};

export const SEVERITY_LABELS: Record<TrafficSeverity, string> = {
  low: "Flowing",
  moderate: "Moderate",
  heavy: "Heavy",
  severe: "Severe",
};

export const ALERT_SEVERITY_COLORS: Record<string, string> = {
  low: "#58D3A0",
  moderate: "#F5B544",
  high: "#FF7B7B",
  critical: "#E5484D",
};

const AQI_HEX: Record<string, string> = {
  good: "#3FB68B",
  moderate: "#F5B544",
  sensitive: "#F08A4B",
  unhealthy: "#EF6A6A",
  "very-unhealthy": "#E05858",
  hazardous: "#D94856",
};

export interface ExploreMapModel {
  points: MapPoint[];
  lines: MapLine[];
}

export function buildExploreMapModel(input: {
  mode: DataMode;
  now: Date;
  savedPlaces: SavedPlace[];
  focus: FocusLocation | null;
}): ExploreMapModel {
  const { mode, now, savedPlaces, focus } = input;
  const points: MapPoint[] = [];
  const lines: MapLine[] = [];

  // Curated reference places are available in both modes.
  for (const place of GAZETTEER) {
    points.push({
      id: `place-${place.id}`,
      layer: "places",
      coordinates: place.coordinates,
      title: place.name,
      subtitle: `${place.area} · ${place.kind === "station" ? "Transit node" : place.kind === "landmark" ? "Landmark" : "Area"} · Reference place`,
      color: "#8FD3C8",
      radius: 5.8,
      category: "reference",
    });
  }

  if (focus) {
    points.push({
      id: FOCUS_POINT_ID,
      layer: "places",
      coordinates: focus.coordinates,
      title: focus.label,
      subtitle: `${focus.area} · ${focus.kind === "external" ? "OpenStreetMap search" : "Searched location"}`,
      color: "#F5B544",
      radius: 9,
      category: "focus",
    });
  }

  for (const place of savedPlaces) {
    points.push({
      id: `saved-${place.id}`,
      layer: "saved",
      coordinates: place.coordinates,
      title: place.name,
      subtitle: `${place.category === "home" ? "Home" : place.category === "work" ? "Work" : "Saved place"} · ${place.area}`,
      color: "#C792EA",
      radius: 8,
      category: "saved",
    });
  }

  if (mode === "demo") {
    const hour = currentDhakaHour(now);
    const corridors = getDemoTrafficCorridors(now);
    for (const corridor of corridors) {
      const reading = readingFromCorridor(corridor, hour, now);
      lines.push({
        id: `corridor-${corridor.id}`,
        layer: "traffic",
        coordinates: corridor.coordinates,
        color: SEVERITY_COLORS[reading.severity],
        width: 4.6,
        title: corridor.name,
        subtitle: `${SEVERITY_LABELS[reading.severity]} · index ${reading.index}/100 · Demo corridor`,
      });
    }

    for (const stop of DEMO_STOPS) {
      if (stop.modes.includes("metro")) {
        points.push({
          id: `stop-${stop.id}`,
          layer: "metro",
          coordinates: stop.coordinates,
          title: stop.name,
          subtitle: `${stop.area} · Metro station${stop.isInterchange ? " · Interchange" : ""} · Demo reference`,
          color: "#2BB3A3",
          radius: stop.isInterchange ? 8.5 : 6.8,
          category: "metro",
        });
      } else if (stop.modes.includes("bus")) {
        points.push({
          id: `stop-${stop.id}`,
          layer: "busStops",
          coordinates: stop.coordinates,
          title: stop.name,
          subtitle: `${stop.area} · Bus stop · Demo`,
          color: "#F5B544",
          radius: 7,
          category: "bus",
        });
      }
    }

    for (const route of getDemoTransitRoutes(now)) {
      if (route.mode !== "bus") continue;
      const stops = getStopsForRoute(route);
      if (stops.length < 2) continue;
      lines.push({
        id: `route-${route.id}`,
        layer: "busRoutes",
        coordinates: stops.map((stop) => stop.coordinates),
        color: route.color,
        width: 3.2,
        title: route.name,
        subtitle: `Bus route · ${stops.length} stops · Demo`,
      });
    }

    for (const station of getDemoAirQualityStations()) {
      const snapshot = getDemoAirQualitySnapshot(station.id, now);
      const category = getAqiCategory(snapshot.current.usAqi);
      points.push({
        id: `air-${station.id}`,
        layer: "airStations",
        coordinates: station.coordinates,
        title: station.name,
        subtitle: `US AQI ${snapshot.current.usAqi ?? "—"} · ${category.label} · Demo station`,
        color: AQI_HEX[category.tone] ?? "#58D3A0",
        radius: 8.5,
        category: "air",
      });
    }

    for (const alert of getDemoAlerts(now)) {
      if (!alert.coordinates) continue;
      if (alert.category === "accident" || alert.category === "obstruction") {
        points.push({
          id: `alert-${alert.id}`,
          layer: "incidents",
          coordinates: alert.coordinates,
          title: alert.title,
          subtitle: `${alert.area} · Road incident · Demo alert`,
          color: ALERT_SEVERITY_COLORS[alert.severity] ?? "#F5B544",
          radius: 8.5,
          category: "incident",
        });
      } else if (alert.category === "construction" || alert.category === "closure") {
        points.push({
          id: `alert-${alert.id}`,
          layer: "roadworks",
          coordinates: alert.coordinates,
          title: alert.title,
          subtitle: `${alert.area} · ${alert.category === "closure" ? "Road closure" : "Construction"} · Demo alert`,
          color: ALERT_SEVERITY_COLORS[alert.severity] ?? "#F5B544",
          radius: 8.5,
          category: "roadworks",
        });
      }
    }

    for (const place of getDemoPlaces()) {
      const category = getPlaceCategoryMeta(place.category);
      points.push({
        id: `service-${place.id}`,
        layer: "services",
        coordinates: place.coordinates,
        title: place.name,
        subtitle: `${category.label.replace(/s$/, "")} · ${place.area} · Demo place`,
        color: category.color,
        radius: 6.6,
        category: place.category,
      });
    }
  }

  return { points, lines };
}
