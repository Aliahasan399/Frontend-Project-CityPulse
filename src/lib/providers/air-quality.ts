import { z } from "zod";
import { SOURCES, sourceWithRuntime } from "@/data/sources";
import { parseDhakaLocalTime } from "@/lib/format";
import { normalizeProviderError, ProviderError } from "@/lib/providers/errors";
import type {
  AirQualitySnapshot,
  AirQualityStation,
  Coordinates,
  HourlySeriesPoint,
} from "@/types/domain";

const optionalNumber = z.number().nullable().optional();

const airQualitySchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string(),
  current: z.object({
    time: z.string(),
    us_aqi: optionalNumber,
    pm2_5: optionalNumber,
    pm10: optionalNumber,
    carbon_monoxide: optionalNumber,
    nitrogen_dioxide: optionalNumber,
    sulphur_dioxide: optionalNumber,
    ozone: optionalNumber,
  }),
  hourly: z.object({
    time: z.array(z.string()),
    us_aqi: z.array(z.number().nullable()),
    pm2_5: z.array(z.number().nullable()),
    pm10: z.array(z.number().nullable()),
  }),
});

function buildAirQualityUrl(coordinates: Coordinates): URL {
  const [longitude, latitude] = coordinates;
  const url = new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
  url.searchParams.set("latitude", latitude.toFixed(4));
  url.searchParams.set("longitude", longitude.toFixed(4));
  url.searchParams.set(
    "current",
    "us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone",
  );
  url.searchParams.set("hourly", "us_aqi,pm2_5,pm10");
  url.searchParams.set("timezone", "Asia/Dhaka");
  url.searchParams.set("past_days", "7");
  url.searchParams.set("forecast_days", "2");
  return url;
}

export function normalizeOpenMeteoAirQuality(
  payload: unknown,
  options: { coordinates: Coordinates; stationName?: string; retrievedAt?: Date },
): AirQualitySnapshot {
  const parsed = airQualitySchema.safeParse(payload);
  if (!parsed.success) {
    throw new ProviderError({
      provider: "Open-Meteo air quality",
      kind: "validation",
      message: "Open-Meteo returned air-quality data in an unexpected shape.",
      cause: parsed.error,
    });
  }
  const data = parsed.data;
  const currentTime = data.current.time;
  let endIndex = data.hourly.time.findIndex((time) => time.slice(0, 13) === currentTime.slice(0, 13));
  if (endIndex < 0) endIndex = data.hourly.time.length - 1;
  const startIndex = Math.max(0, endIndex - 167);

  const hourlyAqi: HourlySeriesPoint[] = [];
  const hourlyPm25: HourlySeriesPoint[] = [];
  for (let index = startIndex; index <= endIndex; index += 1) {
    const time = data.hourly.time[index];
    if (!time) continue;
    const iso = parseDhakaLocalTime(time).toISOString();
    const aqi = data.hourly.us_aqi[index];
    const pm25 = data.hourly.pm2_5[index];
    if (typeof aqi === "number" && Number.isFinite(aqi)) hourlyAqi.push({ time: iso, value: aqi });
    if (typeof pm25 === "number" && Number.isFinite(pm25)) hourlyPm25.push({ time: iso, value: pm25 });
  }

  const retrieved = options.retrievedAt ?? new Date();
  const observedAt = parseDhakaLocalTime(currentTime).toISOString();
  const [longitude, latitude] = options.coordinates;
  const station: AirQualityStation = {
    id: "open-meteo-dhaka-grid",
    name: options.stationName ?? "Dhaka grid point",
    area: "Central Dhaka",
    coordinates: [longitude, latitude],
    isDemo: false,
  };
  const usAqi = data.current.us_aqi ?? null;

  return {
    station,
    current: {
      usAqi,
      pm25: data.current.pm2_5 ?? null,
      pm10: data.current.pm10 ?? null,
      no2: data.current.nitrogen_dioxide ?? null,
      so2: data.current.sulphur_dioxide ?? null,
      co: data.current.carbon_monoxide ?? null,
      o3: data.current.ozone ?? null,
    },
    hourlyAqi,
    hourlyPm25,
    observedAt,
    retrievedAt: retrieved.toISOString(),
    meta: sourceWithRuntime(SOURCES.openMeteoAirQuality, {
      observedAt,
      retrievedAt: retrieved.toISOString(),
      geographicCoverage: `CAMS model grid interpolated to ${latitude.toFixed(3)}°N, ${longitude.toFixed(3)}°E`,
    }),
  };
}

export async function fetchOpenMeteoAirQuality(
  coordinates: Coordinates,
  stationName: string,
  signal?: AbortSignal,
): Promise<AirQualitySnapshot> {
  try {
    const response = await fetch(buildAirQualityUrl(coordinates), {
      signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new ProviderError({
        provider: "Open-Meteo air quality",
        kind: "http",
        status: response.status,
        message: `Open-Meteo air quality returned HTTP ${response.status}.`,
      });
    }
    const payload: unknown = await response.json();
    return normalizeOpenMeteoAirQuality(payload, { coordinates, stationName });
  } catch (error) {
    throw normalizeProviderError("Open-Meteo air quality", error);
  }
}
