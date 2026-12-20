import { z } from "zod";
import { normalizeProviderError, ProviderError } from "@/lib/providers/errors";
import type { Coordinates } from "@/types/domain";

export interface ExternalPlaceResult {
  id: string;
  name: string;
  label: string;
  area: string;
  coordinates: Coordinates;
}

const photonResponseSchema = z.object({
  features: z.array(
    z.object({
      geometry: z.object({
        coordinates: z.tuple([z.number(), z.number()]),
      }),
      properties: z
        .object({
          osm_id: z.union([z.number(), z.string()]).optional(),
          osm_type: z.string().optional(),
          name: z.string().optional(),
          street: z.string().optional(),
          locality: z.string().optional(),
          district: z.string().optional(),
          city: z.string().optional(),
          countrycode: z.string().optional(),
        })
        .loose(),
    }),
  ),
});

// Greater Dhaka bounding box used to keep external search relevant to the configured city.
const DHAKA_BOUNDS = {
  minLng: 90.0,
  maxLng: 90.85,
  minLat: 23.45,
  maxLat: 24.15,
};

/**
 * Photon (Komoot) geocoder over OpenStreetMap data. Called only on explicit
 * submit — never on every keystroke — to respect public usage limits.
 */
export async function searchOpenStreetMap(
  query: string,
  signal?: AbortSignal,
): Promise<ExternalPlaceResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", trimmed);
  url.searchParams.set("limit", "6");
  url.searchParams.set("lang", "en");
  url.searchParams.set("lat", "23.7465");
  url.searchParams.set("lon", "90.3956");

  try {
    const response = await fetch(url, {
      signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new ProviderError({
        provider: "OpenStreetMap search",
        kind: "http",
        status: response.status,
        message: `OpenStreetMap search returned ${response.status}.`,
      });
    }
    const parsed = photonResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      throw new ProviderError({
        provider: "OpenStreetMap search",
        kind: "validation",
        message: "OpenStreetMap search returned an unexpected response.",
      });
    }

    const seen = new Set<string>();
    const results: ExternalPlaceResult[] = [];
    for (const feature of parsed.data.features) {
      const [lng, lat] = feature.geometry.coordinates;
      if (
        lng < DHAKA_BOUNDS.minLng ||
        lng > DHAKA_BOUNDS.maxLng ||
        lat < DHAKA_BOUNDS.minLat ||
        lat > DHAKA_BOUNDS.maxLat
      ) {
        continue;
      }
      const props = feature.properties;
      const name = props.name?.trim() || props.street?.trim() || props.locality?.trim();
      if (!name) continue;
      const parts = [name, props.street, props.district || props.locality, props.city].filter(
        (part, index, arr): part is string => Boolean(part) && arr.indexOf(part) === index,
      );
      const id = `${props.osm_type ?? "osm"}-${props.osm_id ?? `${lat}-${lng}`}`;
      if (seen.has(id)) continue;
      seen.add(id);
      results.push({
        id,
        name,
        label: parts.join(", "),
        area: props.district || props.locality || props.city || "Dhaka",
        coordinates: [lng, lat],
      });
    }
    return results.slice(0, 5);
  } catch (error) {
    throw normalizeProviderError("OpenStreetMap search", error);
  }
}
