import type {
  WeatherCondition,
  WeatherDailyPoint,
  WeatherHourlyPoint,
  WeatherSnapshot,
} from "@/types/domain";
import { SOURCES, sourceWithRuntime } from "@/data/sources";
import { weatherCodeToCondition } from "@/lib/weather";

interface DemoDay {
  maxC: number;
  minC: number;
  code: number;
  precipProb: number;
}

const DEMO_DAYS: DemoDay[] = [
  { maxC: 23.4, minC: 13.2, code: 2, precipProb: 30 },
  { maxC: 24.1, minC: 13.8, code: 1, precipProb: 15 },
  { maxC: 24.8, minC: 14.2, code: 2, precipProb: 20 },
  { maxC: 23.6, minC: 13.5, code: 3, precipProb: 35 },
  { maxC: 22.8, minC: 12.9, code: 1, precipProb: 10 },
  { maxC: 23.9, minC: 13.4, code: 0, precipProb: 5 },
  { maxC: 25.1, minC: 14.6, code: 2, precipProb: 15 },
];

const SUNRISE = "06:36";
const SUNSET = "17:16";

function toDhakaDateString(date: Date): string {
  // en-CA yields YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function toDhakaDateParts(date: Date): { dateString: string; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return {
    dateString: `${get("year")}-${get("month")}-${get("day")}`,
    hour: Number(get("hour")) % 24,
    minute: Number(get("minute")),
  };
}

function demoHourCondition(hour: number, offset: number): { code: number; precipProb: number } {
  if (offset === 0 && hour >= 17 && hour <= 19) return { code: 51, precipProb: 35 };
  if (offset === 2 && hour >= 15 && hour <= 18) return { code: 51, precipProb: 30 };
  if (hour >= 6 && hour <= 9) return { code: 45, precipProb: 10 };
  if (hour >= 10 && hour <= 15) return { code: 2, precipProb: 10 };
  return { code: 1, precipProb: 5 };
}

export function getDemoWeatherSnapshot(
  now: Date = new Date(),
  locationName = "Dhaka",
): WeatherSnapshot {
  const { hour: currentHour, minute } = toDhakaDateParts(now);
  const rounded = new Date(now);
  rounded.setMinutes(minute - (minute % 15), 0, 0);
  const observedAt = now.toISOString();
  const retrievedAt = now.toISOString();

  const hourly: WeatherHourlyPoint[] = [];
  for (let step = 0; step < 24; step += 1) {
    const future = new Date(now.getTime() + step * 3600_000);
    const parts = toDhakaDateParts(future);
    const hour = parts.hour;
    const dayOffset = step < 24 - currentHour ? 0 : 1;
    // A daily temperature curve: coolest around 05:30, warmest around 15:00.
    const cycle = Math.cos(((hour - 15) / 24) * Math.PI * 2);
    const temp = 19 + 4.8 * cycle - Math.max(0, hour - 20) * 0.12;
    const weather = demoHourCondition(hour, dayOffset);
    hourly.push({
      time: future.toISOString(),
      temperatureC: Math.round(temp * 10) / 10,
      precipitationProbabilityPct: weather.precipProb,
      weatherCode: weather.code,
      condition: weatherCodeToCondition(weather.code),
    });
  }

  const daily: WeatherDailyPoint[] = DEMO_DAYS.map((day, index) => {
    const future = new Date(now.getTime() + index * 86_400_000);
    const date = toDhakaDateString(future);
    return {
      date,
      weatherCode: day.code,
      condition: weatherCodeToCondition(day.code) as WeatherCondition,
      maxC: day.maxC,
      minC: day.minC,
      precipitationProbabilityPct: day.precipProb,
      sunrise: `${date}T${SUNRISE}`,
      sunset: `${date}T${SUNSET}`,
    };
  });

  const currentTemp = 22.4 - Math.max(0, currentHour - 20) * 0.2;
  return {
    location: {
      name: `${locationName} · demo`,
      coordinates: [90.3956, 23.7465],
    },
    current: {
      temperatureC: Math.round(currentTemp * 10) / 10,
      feelsLikeC: Math.round((currentTemp - 0.6) * 10) / 10,
      humidityPct: 64,
      precipitationMm: 0,
      windSpeedKph: 9.4,
      windDirectionDeg: 318,
      visibilityM: 6200,
      weatherCode: 2,
      condition: "partly-cloudy",
      observedAt,
    },
    hourly,
    daily,
    retrievedAt,
    meta: sourceWithRuntime(SOURCES.demoWeather, {
      observedAt: rounded.toISOString(),
      retrievedAt,
    }),
  };
}

export function getDemoDhakaDateString(now: Date = new Date()): string {
  return toDhakaDateString(now);
}
