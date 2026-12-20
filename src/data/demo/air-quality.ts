import type {
  AirQualitySnapshot,
  AirQualityStation,
  HourlySeriesPoint,
  PollutantReadings,
} from "@/types/domain";
import { SOURCES, sourceWithRuntime } from "@/data/sources";
import { clamp } from "@/lib/utils";

interface DemoStationSeed {
  id: string;
  name: string;
  nameBn: string;
  area: string;
  coordinates: [number, number];
  baseAqi: number;
  seed: number;
  no2: number;
  so2: number;
  co: number;
  o3: number;
}

// Illustrative stations, NOT official Department of Environment monitoring records.
const STATION_SEEDS: DemoStationSeed[] = [
  { id: "agargaon", name: "Agargaon", nameBn: "আগারগাঁও", area: "Agargaon", coordinates: [90.3795, 23.778], baseAqi: 158, seed: 3, no2: 29, so2: 8, co: 720, o3: 52 },
  { id: "farmgate", name: "Farmgate", nameBn: "ফার্মগেট", area: "Farmgate", coordinates: [90.3895, 23.7562], baseAqi: 172, seed: 5, no2: 34, so2: 9, co: 810, o3: 48 },
  { id: "mirpur", name: "Mirpur 10", nameBn: "মিরপুর ১০", area: "Mirpur", coordinates: [90.3745, 23.8223], baseAqi: 168, seed: 7, no2: 31, so2: 7, co: 760, o3: 44 },
  { id: "uttara", name: "Uttara", nameBn: "উত্তরা", area: "Uttara", coordinates: [90.3973, 23.8759], baseAqi: 149, seed: 11, no2: 24, so2: 6, co: 620, o3: 56 },
  { id: "mohakhali", name: "Mohakhali", nameBn: "মহাখালী", area: "Mohakhali", coordinates: [90.3995, 23.7776], baseAqi: 161, seed: 13, no2: 38, so2: 10, co: 840, o3: 45 },
  { id: "rampura", name: "Rampura", nameBn: "রামপুরা", area: "Rampura", coordinates: [90.4218, 23.7586], baseAqi: 136, seed: 17, no2: 27, so2: 7, co: 680, o3: 60 },
];

const HOURS_OF_HISTORY = 7 * 24;

function dhakaHour(date: Date): number {
  const hour = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    hour12: false,
  }).format(date);
  return Number.parseInt(hour, 10) % 24;
}

function topOfHour(date: Date): Date {
  const copy = new Date(date);
  copy.setUTCMinutes(0, 0, 0);
  return copy;
}

function aqiAt(seed: DemoStationSeed, date: Date): number {
  const hour = dhakaHour(date);
  const dayIndex = Math.floor((date.getTime() - seed.seed * 3600_000) / 86_400_000);
  const diurnal =
    hour >= 7 && hour <= 11 ? 16 * Math.sin(((hour - 7) / 4) * Math.PI) : hour >= 17 && hour <= 22 ? 12 * Math.sin(((hour - 17) / 5) * Math.PI) : -6;
  const drift = 7 * Math.sin(seed.seed * 0.9 + (date.getTime() / 3600_000) * 0.09);
  const dayEffect = ((dayIndex % 5) - 2) * 2.2;
  return Math.round(clamp(seed.baseAqi + diurnal + drift + dayEffect, 42, 280));
}

function localHourIso(date: Date): string {
  // Keep ISO UTC timestamps; chart formatters convert to Asia/Dhaka.
  return date.toISOString();
}

function buildSeries(seed: DemoStationSeed, now: Date): { aqi: HourlySeriesPoint[]; pm25: HourlySeriesPoint[] } {
  const end = topOfHour(now);
  const aqi: HourlySeriesPoint[] = [];
  const pm25: HourlySeriesPoint[] = [];
  for (let index = HOURS_OF_HISTORY - 1; index >= 0; index -= 1) {
    const time = new Date(end.getTime() - index * 3600_000);
    const value = aqiAt(seed, time);
    const iso = localHourIso(time);
    aqi.push({ time: iso, value });
    pm25.push({ time: iso, value: Math.round(value * 0.42 * 10) / 10 });
  }
  return { aqi, pm25 };
}

export function getDemoAirQualityStations(): AirQualityStation[] {
  return STATION_SEEDS.map((seed) => ({
    id: seed.id,
    name: seed.name,
    nameBn: seed.nameBn,
    area: seed.area,
    coordinates: seed.coordinates,
    isDemo: true,
  }));
}

export function getDemoAirQualitySnapshot(
  stationId: string,
  now: Date = new Date(),
): AirQualitySnapshot {
  const seed = STATION_SEEDS.find((item) => item.id === stationId) ?? STATION_SEEDS[0]!;
  const series = buildSeries(seed, now);
  const lastAqi = series.aqi[series.aqi.length - 1]?.value ?? seed.baseAqi;
  const observedAt = series.aqi[series.aqi.length - 1]?.time ?? topOfHour(now).toISOString();
  const current: PollutantReadings = {
    usAqi: lastAqi,
    pm25: Math.round(lastAqi * 0.42 * 10) / 10,
    pm10: Math.round(lastAqi * 0.65 * 10) / 10,
    no2: seed.no2 + Math.round((lastAqi - seed.baseAqi) * 0.25),
    so2: seed.so2,
    co: seed.co + (lastAqi - seed.baseAqi) * 4,
    o3: seed.o3 - Math.round((lastAqi - seed.baseAqi) * 0.2),
  };
  const retrievedAt = now.toISOString();
  return {
    station: {
      id: seed.id,
      name: seed.name,
      nameBn: seed.nameBn,
      area: seed.area,
      coordinates: seed.coordinates,
      isDemo: true,
    },
    current,
    hourlyAqi: series.aqi,
    hourlyPm25: series.pm25,
    observedAt,
    retrievedAt,
    meta: sourceWithRuntime(SOURCES.demoAirQuality, {
      observedAt,
      retrievedAt,
      units: {
        usAqi: "US AQI index",
        pm25: "µg/m³",
        pm10: "µg/m³",
        no2: "µg/m³",
        so2: "µg/m³",
        co: "µg/m³",
        o3: "µg/m³",
      },
    }),
  };
}

export function getDemoCityAverageAqi(now: Date = new Date()): number {
  const values = STATION_SEEDS.map((seed) => getDemoAirQualitySnapshot(seed.id, now).current.usAqi ?? 0);
  return Math.round(values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1));
}
