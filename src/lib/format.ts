import type { Language } from "@/i18n/dictionaries";
import type { Coordinates, DistanceUnit, TemperatureUnit } from "@/types/domain";

export const DHAKA_TIMEZONE = "Asia/Dhaka";

export function localeFor(language: Language): string {
  return language === "bn" ? "bn-BD" : "en-GB";
}

export function formatDateTime(
  input: string | number | Date,
  language: Language = "en",
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  },
): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(localeFor(language), {
    timeZone: DHAKA_TIMEZONE,
    ...options,
  }).format(date);
}

export function formatTime(
  input: string | number | Date,
  language: Language = "en",
  withSeconds = false,
): string {
  return formatDateTime(input, language, {
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" } : {}),
  });
}

export function formatDateLong(
  input: string | number | Date,
  language: Language = "en",
): string {
  return formatDateTime(input, language, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatDateShort(
  input: string | number | Date,
  language: Language = "en",
): string {
  return formatDateTime(input, language, { day: "numeric", month: "short" });
}

export function formatWeekday(
  input: string | number | Date,
  language: Language = "en",
  style: "short" | "long" = "short",
): string {
  return formatDateTime(input, language, { weekday: style });
}

export function formatRelativeTime(
  input: string | number | Date,
  now: Date = new Date(),
  language: Language = "en",
): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return "—";
  const diffSeconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const abs = Math.abs(diffSeconds);
  const formatter = new Intl.RelativeTimeFormat(localeFor(language), { numeric: "auto" });
  if (abs < 60) return formatter.format(diffSeconds, "second");
  const minutes = Math.round(diffSeconds / 60);
  if (Math.abs(minutes) < 60) return formatter.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 14) return formatter.format(days, "day");
  return formatDateShort(date, language);
}

/**
 * Parses API timestamps that have no timezone suffix (Open-Meteo returns local
 * wall-clock times for the requested timezone). We treat them as Dhaka time.
 */
export function parseDhakaLocalTime(value: string): Date {
  if (/[zZ]|[+-]\d{2}:?\d{2}$/.test(value)) return new Date(value);
  return new Date(`${value}+06:00`);
}

export function formatDhakaClockFromIso(value: string, language: Language = "en"): string {
  const date = parseDhakaLocalTime(value);
  return formatTime(date, language);
}

export function formatNumber(
  value: number,
  language: Language = "en",
  options: Intl.NumberFormatOptions = {},
): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(localeFor(language), options).format(value);
}

export function convertTemperature(
  celsius: number,
  unit: TemperatureUnit,
): number {
  return unit === "f" ? celsius * (9 / 5) + 32 : celsius;
}

export function formatTemperature(
  celsius: number,
  unit: TemperatureUnit,
  language: Language = "en",
  digits = 0,
): string {
  const value = convertTemperature(celsius, unit);
  const suffix = unit === "f" ? "°F" : "°C";
  return `${formatNumber(value, language, {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  })}${suffix}`;
}

export function formatSpeed(
  kph: number,
  distanceUnit: DistanceUnit,
  language: Language = "en",
): string {
  if (distanceUnit === "mi") {
    return `${formatNumber(kph * 0.621371, language, { maximumFractionDigits: 0 })} mph`;
  }
  return `${formatNumber(kph, language, { maximumFractionDigits: 0 })} km/h`;
}

export function convertDistanceKm(km: number, unit: DistanceUnit): number {
  return unit === "mi" ? km * 0.621371 : km;
}

export function formatDistance(
  km: number,
  unit: DistanceUnit,
  language: Language = "en",
): string {
  if (!Number.isFinite(km)) return "—";
  const value = convertDistanceKm(km, unit);
  const digits = value < 10 ? 1 : 0;
  return `${formatNumber(value, language, {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  })} ${unit === "mi" ? "mi" : "km"}`;
}

export function formatMeters(m: number, language: Language = "en"): string {
  if (m >= 1000) {
    return `${formatNumber(m / 1000, language, { maximumFractionDigits: 1 })} km`;
  }
  return `${formatNumber(Math.round(m), language)} m`;
}

export function formatCurrencyBdt(amount: number, language: Language = "en"): string {
  const formatted = formatNumber(Math.round(amount), language);
  return `৳${formatted}`;
}

export function formatCoordinates(coordinates: Coordinates): string {
  const [lng, lat] = coordinates;
  return `${Math.abs(lat).toFixed(4)}°${lat >= 0 ? "N" : "S"}, ${Math.abs(lng).toFixed(4)}°${lng >= 0 ? "E" : "W"}`;
}

export function formatPercent(value: number, language: Language = "en", digits = 0): string {
  return `${formatNumber(value, language, {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  })}%`;
}
