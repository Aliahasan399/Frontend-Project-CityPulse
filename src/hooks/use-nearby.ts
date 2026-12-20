"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getDemoPlaces } from "@/data/demo/nearby";
import { SOURCES, sourceWithRuntime } from "@/data/sources";
import { haversineKm } from "@/lib/geo";
import { fetchNearbyPlaces } from "@/lib/providers/nearby";
import { useAppStore } from "@/store/app-store";
import type { Coordinates, NearbyResult, PlaceCategory } from "@/types/domain";

export interface NearbyRequest {
  category: PlaceCategory;
  center: Coordinates;
  centerLabel: string;
  radiusM: number;
}

export function buildDemoNearbyResult(request: NearbyRequest): NearbyResult {
  const now = new Date();
  const retrievedAt = now.toISOString();
  const places = getDemoPlaces(request.category)
    .map((place) => ({
      ...place,
      distanceKm: haversineKm(request.center, place.coordinates),
    }))
    .filter((place) => place.distanceKm * 1000 <= request.radiusM)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 30)
    .map((place) => ({
      id: place.id,
      name: place.name,
      category: place.category,
      area: place.area,
      coordinates: place.coordinates,
      source: place.source,
      osmUrl: place.osmUrl,
      tags: place.tags,
    }));
  return {
    center: request.center,
    centerLabel: request.centerLabel,
    radiusM: request.radiusM,
    places,
    retrievedAt,
    meta: sourceWithRuntime(SOURCES.demoPlaces, {
      observedAt: retrievedAt,
      retrievedAt,
    }),
  };
}

export function useNearby(request: NearbyRequest, options?: { enabled?: boolean }) {
  const mode = useAppStore((state) => state.dataMode);
  const enabled = options?.enabled ?? true;
  const centerKey = `${request.center[0].toFixed(4)},${request.center[1].toFixed(4)}`;
  return useQuery({
    queryKey: [
      "nearby",
      mode,
      request.category,
      centerKey,
      Math.round(request.radiusM),
    ],
    queryFn: ({ signal }) =>
      mode === "demo"
        ? Promise.resolve(buildDemoNearbyResult(request))
        : fetchNearbyPlaces(
            request.category,
            request.center,
            request.centerLabel,
            request.radiusM,
            signal,
          ),
    enabled: mode === "demo" ? enabled : enabled && Boolean(request.category),
    staleTime: mode === "demo" ? Number.POSITIVE_INFINITY : 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
}
