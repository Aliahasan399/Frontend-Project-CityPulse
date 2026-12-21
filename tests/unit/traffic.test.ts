import { describe, expect, it } from "vitest";
import {
  averageIndex,
  citywideHourlyProfile,
  extraMinutes,
  formatHourLabel,
  getTrafficSeverity,
  peakWindow,
  readingFromCorridor,
  speedFromCongestion,
} from "@/lib/traffic";
import { getDemoTrafficCorridors } from "@/data/demo/traffic";

const NOW = new Date("2026-12-20T06:00:00.000Z");

describe("traffic classification and calculations", () => {
  it("classifies congestion index thresholds without gaps", () => {
    expect(getTrafficSeverity(0)).toBe("low");
    expect(getTrafficSeverity(24)).toBe("low");
    expect(getTrafficSeverity(25)).toBe("moderate");
    expect(getTrafficSeverity(49)).toBe("moderate");
    expect(getTrafficSeverity(50)).toBe("heavy");
    expect(getTrafficSeverity(69)).toBe("heavy");
    expect(getTrafficSeverity(70)).toBe("severe");
    expect(getTrafficSeverity(100)).toBe("severe");
  });

  it("reduces speed as congestion increases and clamps out-of-range values", () => {
    expect(speedFromCongestion(40, 0)).toBe(40);
    expect(speedFromCongestion(40, 100)).toBeCloseTo(8.8, 5);
    expect(speedFromCongestion(40, 150)).toBeCloseTo(speedFromCongestion(40, 100), 5);
    expect(speedFromCongestion(40, -20)).toBe(40);
    expect(speedFromCongestion(40, 60)).toBeLessThan(speedFromCongestion(40, 30));
  });

  it("builds readings whose travel time exceeds free-flow time when congested", () => {
    const corridor = getDemoTrafficCorridors(NOW)[0]!;
    const reading = readingFromCorridor(corridor, 9, NOW);
    expect(reading.hour).toBe(9);
    expect(reading.index).toBe(corridor.hourlyIndex[9]);
    expect(reading.travelMinutes).toBeGreaterThanOrEqual(reading.freeFlowMinutes);
    expect(extraMinutes(reading)).toBe(reading.travelMinutes - reading.freeFlowMinutes);
    expect(reading.meta.status).toBe("simulated");
  });

  it("wraps hours outside 0–23", () => {
    const corridor = getDemoTrafficCorridors(NOW)[0]!;
    expect(readingFromCorridor(corridor, 25, NOW).hour).toBe(1);
    expect(readingFromCorridor(corridor, -1, NOW).hour).toBe(23);
  });

  it("computes citywide averages and a 24-value profile", () => {
    const corridors = getDemoTrafficCorridors(NOW);
    expect(corridors).toHaveLength(6);
    for (const corridor of corridors) {
      expect(corridor.hourlyIndex).toHaveLength(24);
      expect(Math.max(...corridor.hourlyIndex)).toBeLessThanOrEqual(100);
      expect(Math.min(...corridor.hourlyIndex)).toBeGreaterThanOrEqual(0);
    }
    const readings = corridors.map((corridor, index) => readingFromCorridor(corridor, index, NOW));
    const expected = Math.round(readings.reduce((sum, item) => sum + item.index, 0) / readings.length);
    expect(averageIndex(readings)).toBe(expected);
    expect(averageIndex([])).toBe(0);
    const profile = citywideHourlyProfile(corridors);
    expect(profile).toHaveLength(24);
    expect(profile.every((value) => value >= 0 && value <= 100)).toBe(true);
  });

  it("finds a peak window around the maximum hour", () => {
    const profile = [5, 5, 5, 10, 20, 40, 70, 85, 90, 75, 50, 30, 20, 15, 20, 40, 70, 90, 95, 80, 60, 40, 25, 10];
    const result = peakWindow(profile);
    expect(result.peakHour).toBe(18);
    expect(result.peakIndex).toBe(95);
    expect(result.start).toBeLessThanOrEqual(18);
    expect(result.end).toBeGreaterThanOrEqual(18);
  });

  it("formats hour labels with leading zeros", () => {
    expect(formatHourLabel(0)).toBe("00:00");
    expect(formatHourLabel(9)).toBe("09:00");
    expect(formatHourLabel(25)).toBe("01:00");
  });
});
