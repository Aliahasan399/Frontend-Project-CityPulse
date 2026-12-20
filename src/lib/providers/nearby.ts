import { z } from "zod";
import { SOURCES, sourceWithRuntime } from "@/data/sources";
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
          response.status === 429 || response.status === 504
            ? "OpenStreetMap's public query service is busy right now. Wait a moment and try again."
            : `OpenStreetMap returned HTTP ${response.status}.`,
      });
    }
    const payload: unknown = await response.json();
    return normalizeOverpassNearby(payload, {
      category,
      center,
      centerLabel,
      radiusM,
    });
  } catch (error) {
    throw normalizeProviderError("OpenStreetMap Overpass", error);
  }
}
