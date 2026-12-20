"use client";

import { useMemo } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { DHAKA_CENTER } from "@/data/cities";
import {
  getDemoAirQualitySnapshot,
  getDemoAirQualityStations,
} from "@/data/demo/air-quality";
import { fetchOpenMeteoAirQuality } from "@/lib/providers/air-quality";
import { useAppStore } from "@/store/app-store";
import type { AirQualityStation, Coordinates } from "@/types/domain";

export function useAirQuality(options?: {
  stationId?: string;
  coordinates?: Coordinates;
  locationName?: string;
}) {
  const mode = useAppStore((state) => state.dataMode);
  const coordinates = options?.coordinates ?? DHAKA_CENTER;
  const locationName = options?.locationName ?? "Dhaka";
  const demoStations = useMemo(() => getDemoAirQualityStations(), []);
  const selectedDemoStation =
    demoStations.find((station) => station.id === options?.stationId) ?? demoStations[0];

  const liveStation = useMemo<AirQualityStation>(
    () => ({
      id: "open-meteo-dhaka-grid",
      name: locationName,
      area: "Model grid point",
      coordinates,
      isDemo: false,
    }),
    [coordinates, locationName],
  );

  const query = useQuery({
    queryKey: [
      "air-quality",
      mode,
      mode === "demo"
        ? (selectedDemoStation?.id ?? "agargaon")
        : `${coordinates[0].toFixed(4)},${coordinates[1].toFixed(4)},${locationName}`,
    ],
    queryFn: ({ signal }) =>
      mode === "demo"
        ? Promise.resolve(
            getDemoAirQualitySnapshot(selectedDemoStation?.id ?? "agargaon", new Date()),
          )
        : fetchOpenMeteoAirQuality(coordinates, locationName, signal),
    staleTime: mode === "demo" ? Number.POSITIVE_INFINITY : 10 * 60 * 1000,
    refetchInterval: mode === "live" ? 15 * 60 * 1000 : false,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const stations: AirQualityStation[] =
    mode === "demo" ? demoStations : query.data?.station ? [query.data.station] : [liveStation];
  const activeStationId =
    mode === "demo" ? (selectedDemoStation?.id ?? "agargaon") : liveStation.id;

  return { ...query, mode, stations, activeStationId };
}
