import type { TrafficCorridor, TrafficReading, TrafficSeverity } from "@/types/domain";
import { SOURCES, sourceWithRuntime } from "@/data/sources";
import { clamp } from "@/lib/utils";

export function getTrafficSeverity(index: number): TrafficSeverity {
  if (index >= 70) return "severe";
  if (index >= 50) return "heavy";
  if (index >= 25) return "moderate";
  return "low";
}

export function speedFromCongestion(freeFlowSpeedKph: number, index: number): number {
  const speedFactor = 1 - (clamp(index, 0, 100) / 100) * 0.78;
  return Math.max(4, freeFlowSpeedKph * speedFactor);
}

export function travelMinutesFromSpeed(lengthKm: number, speedKph: number): number {
  return (lengthKm / Math.max(speedKph, 1)) * 60;
}

export function readingFromCorridor(
  corridor: TrafficCorridor,
  hour: number,
  now: Date = new Date(),
): TrafficReading {
  const safeHour = ((Math.floor(hour) % 24) + 24) % 24;
  const index = clamp(corridor.hourlyIndex[safeHour] ?? 0, 0, 100);
  const avgSpeedKph = speedFromCongestion(corridor.freeFlowSpeedKph, index);
  const travelMinutes = travelMinutesFromSpeed(corridor.lengthKm, avgSpeedKph);
  const freeFlowMinutes = corridor.freeFlowMinutes;
  return {
    corridorId: corridor.id,
    hour: safeHour,
    index,
    avgSpeedKph: Math.round(avgSpeedKph * 10) / 10,
    travelMinutes: Math.round(travelMinutes),
    freeFlowMinutes: Math.round(freeFlowMinutes),
    severity: getTrafficSeverity(index),
    observedAt: now.toISOString(),
    meta: sourceWithRuntime(SOURCES.demoTraffic, {
      observedAt: now.toISOString(),
      retrievedAt: now.toISOString(),
    }),
  };
}

export function extraMinutes(reading: TrafficReading): number {
  return Math.max(0, reading.travelMinutes - reading.freeFlowMinutes);
}

export function averageIndex(readings: TrafficReading[]): number {
  if (readings.length === 0) return 0;
  return Math.round(readings.reduce((sum, item) => sum + item.index, 0) / readings.length);
}

export function citywideHourlyProfile(corridors: TrafficCorridor[]): number[] {
  return Array.from({ length: 24 }, (_, hour) => {
    if (corridors.length === 0) return 0;
    const total = corridors.reduce((sum, corridor) => sum + (corridor.hourlyIndex[hour] ?? 0), 0);
    return Math.round(total / corridors.length);
  });
}

export function peakWindow(hourly: number[]): { start: number; end: number; peakHour: number; peakIndex: number } {
  let peakHour = 0;
  let peakIndex = -1;
  hourly.forEach((value, hour) => {
    if (value > peakIndex) {
      peakIndex = value;
      peakHour = hour;
    }
  });
  let start = peakHour;
  while (start > 0 && (hourly[start - 1] ?? 0) >= peakIndex * 0.7) start -= 1;
  let end = peakHour;
  while (end < 23 && (hourly[end + 1] ?? 0) >= peakIndex * 0.7) end += 1;
  return { start, end, peakHour, peakIndex };
}

export function formatHourLabel(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  return `${String(normalized).padStart(2, "0")}:00`;
}
