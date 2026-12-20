import { z } from "zod";
import { SOURCES, sourceWithRuntime } from "@/data/sources";
import { parseDhakaLocalTime } from "@/lib/format";
import { normalizeProviderError, ProviderError } from "@/lib/providers/errors";
import { weatherCodeToCondition } from "@/lib/weather";
import type {
  Coordinates,
  WeatherDailyPoint,
  WeatherHourlyPoint,
  WeatherSnapshot,
} from "@/types/domain";

const numberOrNull = z.number().nullable();

const forecastSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string(),
  current: z.object({
    time: z.string(),
    temperature_2m: z.number(),
    relative_humidity_2m: z.number(),
    apparent_temperature: z.number(),
    precipitation: z.number(),
    weather_code: z.number(),
    wind_speed_10m: z.number(),
    wind_direction_10m: z.number(),
    visibility: numberOrNull.optional(),
  }),
  hourly: z.object({
    time: z.array(z.string()),
    temperature_2m: z.array(numberOrNull),
    precipitation_probability: z.array(numberOrNull),
    weather_code: z.array(numberOrNull),
  }),
  daily: z.object({
    time: z.array(z.string()),
    weather_code: z.array(numberOrNull),
    temperature_2m_max: z.array(numberOrNull),
    temperature_2m_min: z.array(numberOrNull),
    precipitation_probability_max: z.array(numberOrNull),
    sunrise: z.array(z.string()),
    sunset: z.array(z.string()),
  }),
});

function buildForecastUrl(coordinates: Coordinates): URL {
  const [longitude, latitude] = coordinates;
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", latitude.toFixed(4));
  url.searchParams.set("longitude", longitude.toFixed(4));
  url.searchParams.set(
    "current",
    "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,visibility",
  );
  url.searchParams.set("hourly", "temperature_2m,precipitation_probability,weather_code");
  url.searchParams.set(
    "daily",
    "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset",
  );
  url.searchParams.set("timezone", "Asia/Dhaka");
  url.searchParams.set("forecast_days", "7");
  url.searchParams.set("temperature_unit", "celsius");
  url.searchParams.set("wind_speed_unit", "kmh");
  url.searchParams.set("precipitation_unit", "mm");
  return url;
}

export function normalizeOpenMeteoWeather(
  payload: unknown,
  options: { coordinates: Coordinates; locationName: string; retrievedAt?: Date },
): WeatherSnapshot {
  const parsed = forecastSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ProviderError({
      provider: "Open-Meteo weather",
      kind: "validation",
      message: "Open-Meteo returned weather data in an unexpected shape.",
      cause: parsed.error,
    });
  }
  const data = parsed.data;
  const currentHourKey = `${data.current.time.slice(0, 13)}:00`;
  let startIndex = data.hourly.time.findIndex((time) => time >= currentHourKey);
  if (startIndex < 0) startIndex = 0;

  const hourly: WeatherHourlyPoint[] = [];
  for (let index = startIndex; index < data.hourly.time.length && hourly.length < 24; index += 1) {
    const temp = data.hourly.temperature_2m[index];
    const code = data.hourly.weather_code[index];
    const time = data.hourly.time[index];
    if (temp === null || temp === undefined || code === null || code === undefined || !time) continue;
    hourly.push({
      time,
      temperatureC: temp,
      precipitationProbabilityPct: data.hourly.precipitation_probability[index] ?? 0,
      weatherCode: code,
      condition: weatherCodeToCondition(code),
    });
  }

  const daily: WeatherDailyPoint[] = [];
  for (let index = 0; index < data.daily.time.length; index += 1) {
    const date = data.daily.time[index];
    const maxC = data.daily.temperature_2m_max[index];
    const minC = data.daily.temperature_2m_min[index];
    const code = data.daily.weather_code[index];
    if (!date || maxC === null || maxC === undefined || minC === null || minC === undefined || code === null || code === undefined) {
      continue;
    }
    daily.push({
      date,
      weatherCode: code,
      condition: weatherCodeToCondition(code),
      maxC,
      minC,
      precipitationProbabilityPct: data.daily.precipitation_probability_max[index] ?? 0,
      sunrise: data.daily.sunrise[index] ?? null,
      sunset: data.daily.sunset[index] ?? null,
    });
  }

  if (hourly.length === 0 || daily.length === 0) {
    throw new ProviderError({
      provider: "Open-Meteo weather",
      kind: "validation",
      message: "Open-Meteo returned an incomplete forecast.",
    });
  }

  const retrieved = options.retrievedAt ?? new Date();
  const observedAt = parseDhakaLocalTime(data.current.time).toISOString();
  return {
    location: {
      name: options.locationName,
      coordinates: options.coordinates,
    },
    current: {
      temperatureC: data.current.temperature_2m,
      feelsLikeC: data.current.apparent_temperature,
      humidityPct: data.current.relative_humidity_2m,
      precipitationMm: data.current.precipitation,
      windSpeedKph: data.current.wind_speed_10m,
      windDirectionDeg: data.current.wind_direction_10m,
      visibilityM: data.current.visibility ?? null,
      weatherCode: data.current.weather_code,
      condition: weatherCodeToCondition(data.current.weather_code),
      observedAt,
    },
    hourly,
    daily,
    retrievedAt: retrieved.toISOString(),
    meta: sourceWithRuntime(SOURCES.openMeteoWeather, {
      observedAt,
      retrievedAt: retrieved.toISOString(),
      geographicCoverage: `Model grid at ${options.coordinates[1].toFixed(3)}°N, ${options.coordinates[0].toFixed(3)}°E (${options.locationName})`,
    }),
  };
}

export async function fetchOpenMeteoWeather(
  coordinates: Coordinates,
  locationName: string,
  signal?: AbortSignal,
): Promise<WeatherSnapshot> {
  try {
    const response = await fetch(buildForecastUrl(coordinates), {
      signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new ProviderError({
        provider: "Open-Meteo weather",
        kind: "http",
        status: response.status,
        message: `Open-Meteo weather returned HTTP ${response.status}.`,
      });
    }
    const payload: unknown = await response.json();
    return normalizeOpenMeteoWeather(payload, { coordinates, locationName });
  } catch (error) {
    throw normalizeProviderError("Open-Meteo weather", error);
  }
}
