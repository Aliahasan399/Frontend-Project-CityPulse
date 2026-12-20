"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { DHAKA_CENTER } from "@/data/cities";
import { getDemoWeatherSnapshot } from "@/data/demo/weather";
import { fetchOpenMeteoWeather } from "@/lib/providers/weather";
import { useAppStore } from "@/store/app-store";
import type { Coordinates } from "@/types/domain";

export function weatherQueryKey(
  mode: "live" | "demo",
  coordinates: Coordinates,
  locationName: string,
) {
  return [
    "weather",
    mode,
    coordinates[0].toFixed(4),
    coordinates[1].toFixed(4),
    locationName,
  ] as const;
}

export function useWeather(
  coordinates: Coordinates = DHAKA_CENTER,
  locationName = "Dhaka",
) {
  const mode = useAppStore((state) => state.dataMode);
  const query = useQuery({
    queryKey: weatherQueryKey(mode, coordinates, locationName),
    queryFn: ({ signal }) =>
      mode === "demo"
        ? Promise.resolve(getDemoWeatherSnapshot(new Date(), locationName))
        : fetchOpenMeteoWeather(coordinates, locationName, signal),
    staleTime: mode === "demo" ? Number.POSITIVE_INFINITY : 10 * 60 * 1000,
    refetchInterval: mode === "live" ? 10 * 60 * 1000 : false,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });
  return { ...query, mode };
}
