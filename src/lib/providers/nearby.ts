import { z } from "zod";
import { SOURCES, sourceWithRuntime } from "@/data/sources";
import { haversineKm } from "@/lib/geo";
import { getPlaceCategoryMeta } from "@/lib/places";
import { normalizeProviderError, ProviderError } from "@/lib/providers/errors";
import type { Coordinates, EssentialPlace, NearbyResult, PlaceCategory } from "@/types/domain";

const overpassSchema = z.object({
  osm3s: z
    .object({
      timestamp_osm_base: z.string().optional(),
    })
    .optional(),
  elements: z.array(
    z.object({
      type: z.string(),
      id: z.number(),
      lat: z.number().optional(),
      lon: z.number().optional(),
      center: z.object({ lat: z.number(), lon: z.number() }).optional(),
      tags: z.record(z.string(), z.string()).optional(),
    }),
  ),
});

export function buildOverpassQuery(
  category: PlaceCategory,
  center: Coordinates,
  radiusM: number,
): string {
  const meta = getPlaceCategoryMeta(category);
  const [lng, lat] = center;
  const safeRadius = Math.round(Math.min(Math.max(radiusM, 250), 8000));
  return `[out:json][timeout:20];nwr${meta.osmFilter}(around:${safeRadius},${lat.toFixed(5)},${lng.toFixed(5)});out center 35;`;
}

export function normalizeOverpassNearby(
  payload: unknown,
  options: {
    category: PlaceCategory;
    center: Coordinates;
    centerLabel: string;
    radiusM: number;
    retrievedAt?: Date;
  },
): NearbyResult {
  const parsed = overpassSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ProviderError({
      provider: "OpenStreetMap Overpass",
      kind: "validation",
      message: "OpenStreetMap returned nearby data in an unexpected shape.",
      cause: parsed.error,
    });
  }
  const retrieved = options.retrievedAt ?? new Date();
  const categoryMeta = getPlaceCategoryMeta(options.category);
  const places: EssentialPlace[] = [];
  const seen = new Set<string>();

  for (const element of parsed.data.elements) {
    const lat = element.lat ?? element.center?.lat;
    const lon = element.lon ?? element.center?.lon;
    if (typeof lat !== "number" || typeof lon !== "number") continue;
    const id = `osm-${element.type}-${element.id}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const tags = element.tags ?? {};
    const name = tags.name?.trim() || tags["name:en"]?.trim() || `Unnamed ${categoryMeta.label.toLowerCase().replace(/s$/, "")}`;
    places.push({
      id,
      name,
      category: options.category,
      area: tags["addr:suburb"] || tags["addr:city"] || options.centerLabel,
      coordinates: [lon, lat],
      source: "osm",
      osmUrl: `https://www.openstreetmap.org/${element.type}/${element.id}`,
      tags: {
        ...(tags.amenity ? { amenity: tags.amenity } : {}),
        ...(tags.healthcare ? { healthcare: tags.healthcare } : {}),
        ...(tags.operator ? { operator: tags.operator } : {}),
      },
    });
  }

  const osmBaseTime = parsed.data.osm3s?.timestamp_osm_base ?? null;
  const retrievedAt = retrieved.toISOString();
  const observedAt = osmBaseTime ? new Date(osmBaseTime).toISOString() : null;
  return {
    center: options.center,
    centerLabel: options.centerLabel,
    radiusM: options.radiusM,
    places: places.slice(0, 30),
    retrievedAt,
    meta: sourceWithRuntime(SOURCES.osmOverpass, {
      observedAt,
      retrievedAt,
      geographicCoverage: `OpenStreetMap within ${(options.radiusM / 1000).toFixed(1)} km of ${options.centerLabel}`,
      notes: `On-demand Overpass query for "${categoryMeta.label}". Snapshot timestamp is from the Overpass response. Completeness varies by neighbourhood and names come directly from OSM tags.`,
    }),
  };
}

const nominatimResultSchema = z.array(
  z.object({
    place_id: z.number(),
    lat: z.string(),
    lon: z.string(),
    name: z.string().optional(),
    display_name: z.string(),
    osm_type: z.string().optional(),
    osm_id: z.number().optional(),
    address: z
      .object({
        suburb: z.string().optional(),
        city_district: z.string().optional(),
        city: z.string().optional(),
        town: z.string().optional(),
      })
      .optional(),
  }),
);

/**
 * Bounded structured search used only as a fallback when the primary Overpass
 * endpoint is unavailable. It runs on an explicit user action, never on keystrokes.
 */
export function buildNominatimNearbyUrl(
  category: PlaceCategory,
  center: Coordinates,
  radiusM: number,
): URL {
  const meta = getPlaceCategoryMeta(category);
  const [lng, lat] = center;
  const safeRadius = Math.min(Math.max(radiusM, 250), 8000);
  const deltaLat = safeRadius / 111_000;
  const deltaLng = safeRadius / (111_000 * Math.cos((lat * Math.PI) / 180));
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set(meta.osmKey, meta.osmValue);
  url.searchParams.set(
    "viewbox",
    `${(lng - deltaLng).toFixed(5)},${(lat - deltaLat).toFixed(5)},${(lng + deltaLng).toFixed(5)},${(lat + deltaLat).toFixed(5)}`,
  );
  url.searchParams.set("bounded", "1");
  url.searchParams.set("limit", "20");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("accept-language", "en");
  return url;
}

export function normalizeNominatimNearby(
  payload: unknown,
  options: {
    category: PlaceCategory;
    center: Coordinates;
    centerLabel: string;
    radiusM: number;
    retrievedAt?: Date;
  },
): NearbyResult {
  const parsed = nominatimResultSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ProviderError({
      provider: "OpenStreetMap Nominatim",
      kind: "validation",
      message: "OpenStreetMap Nominatim returned nearby data in an unexpected shape.",
      cause: parsed.error,
    });
  }
  const retrieved = options.retrievedAt ?? new Date();
  const retrievedAt = retrieved.toISOString();
  const categoryMeta = getPlaceCategoryMeta(options.category);
  const seen = new Set<string>();
  const places: EssentialPlace[] = [];
  for (const item of parsed.data) {
    const lat = Number(item.lat);
    const lon = Number(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const coordinates: Coordinates = [lon, lat];
    if (haversineKm(options.center, coordinates) * 1000 > options.radiusM) continue;
    const id = `osm-nominatim-${item.osm_type ?? "place"}-${item.osm_id ?? item.place_id}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const name =
      item.name?.trim() ||
      item.display_name.split(",")[0]?.trim() ||
      `Unnamed ${categoryMeta.label.toLowerCase().replace(/s$/, "")}`;
    places.push({
      id,
      name,
      category: options.category,
      area: item.address?.suburb || item.address?.city_district || item.address?.city || item.address?.town || options.centerLabel,
      coordinates,
      source: "osm",
      osmUrl:
        item.osm_type && item.osm_id
          ? `https://www.openstreetmap.org/${item.osm_type}/${item.osm_id}`
          : `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lon.toFixed(6)}#map=17/${lat.toFixed(5)}/${lon.toFixed(5)}`,
    });
  }
  return {
    center: options.center,
    centerLabel: options.centerLabel,
    radiusM: options.radiusM,
    places: places.slice(0, 30),
    retrievedAt,
    meta: sourceWithRuntime(SOURCES.osmNominatimNearby, {
      observedAt: null,
      retrievedAt,
      geographicCoverage: `OpenStreetMap within ${(options.radiusM / 1000).toFixed(1)} km of ${options.centerLabel}`,
      notes: `Bounded Nominatim fallback search for "${categoryMeta.label}" because Overpass was unavailable. Explicit user action only; results filtered to the chosen radius.`,
    }),
  };
}

async function fetchNearbyViaNominatim(
  category: PlaceCategory,
  center: Coordinates,
  centerLabel: string,
  radiusM: number,
  signal?: AbortSignal,
): Promise<NearbyResult> {
  const response = await fetch(buildNominatimNearbyUrl(category, center, radiusM), {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new ProviderError({
      provider: "OpenStreetMap Nominatim",
      kind: "http",
      status: response.status,
      message: `OpenStreetMap fallback search returned HTTP ${response.status}.`,
    });
  }
  const payload: unknown = await response.json();
  return normalizeNominatimNearby(payload, { category, center, centerLabel, radiusM });
}

export async function fetchNearbyPlaces(
  category: PlaceCategory,
  center: Coordinates,
  centerLabel: string,
  radiusM: number,
  signal?: AbortSignal,
): Promise<NearbyResult> {
  const query = buildOverpassQuery(category, center, radiusM);
  const url = new URL("https://overpass-api.de/api/interpreter");
  url.searchParams.set("data", query);
  try {
    const response = await fetch(url, {
      signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new ProviderError({
        provider: "OpenStreetMap Overpass",
        kind: "http",
        status: response.status,
        message:
          response.status === 429 || response.status === 504 || response.status === 502
            ? "OpenStreetMap's primary query service is busy right now."
            : `OpenStreetMap Overpass returned HTTP ${response.status}.`,
      });
    }
    const payload: unknown = await response.json();
    return normalizeOverpassNearby(payload, {
      category,
      center,
      centerLabel,
      radiusM,
    });
  } catch (primaryError) {
    if (signal?.aborted) throw normalizeProviderError("OpenStreetMap Overpass", primaryError);
    try {
      return await fetchNearbyViaNominatim(category, center, centerLabel, radiusM, signal);
    } catch (fallbackError) {
      if (signal?.aborted) throw normalizeProviderError("OpenStreetMap Overpass", fallbackError);
      const normalized = normalizeProviderError("OpenStreetMap Overpass", primaryError);
      throw new ProviderError({
        provider: "OpenStreetMap",
        kind: normalized.kind,
        status: normalized.status,
        message:
          "OpenStreetMap's public query services are busy or unavailable right now. Wait a moment and try again.",
        cause: fallbackError,
      });
    }
  }
}
