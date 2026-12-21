import { describe, expect, it } from "vitest";
import {
  convertDistanceKm,
  convertTemperature,
  formatCoordinates,
  formatCurrencyBdt,
  formatDistance,
  formatRelativeTime,
  formatTemperature,
  formatTime,
  parseDhakaLocalTime,
} from "@/lib/format";
import { haversineKm, interpolateCoordinates, isValidCoordinates } from "@/lib/geo";

describe("format helpers", () => {
  it("converts temperatures and formats with units", () => {
    expect(convertTemperature(0, "f")).toBe(32);
    expect(convertTemperature(100, "f")).toBe(212);
    expect(convertTemperature(25, "c")).toBe(25);
    expect(formatTemperature(25, "c", "en")).toBe("25°C");
    expect(formatTemperature(0, "f", "en")).toBe("32°F");
  });

  it("converts and formats distances", () => {
    expect(convertDistanceKm(10, "mi")).toBeCloseTo(6.21371, 4);
    expect(formatDistance(2.5, "km", "en")).toBe("2.5 km");
    expect(formatDistance(10, "mi", "en")).toBe("6.2 mi");
  });

  it("formats Dhaka local times in the Asia/Dhaka timezone", () => {
    expect(formatTime("2026-12-20T03:05:00.000Z", "en")).toBe("09:05");
    expect(parseDhakaLocalTime("2026-12-20T09:30").toISOString()).toBe("2026-12-20T03:30:00.000Z");
    expect(parseDhakaLocalTime("2026-12-20T03:30:00.000Z").toISOString()).toBe("2026-12-20T03:30:00.000Z");
  });

  it("formats relative times and handles invalid input", () => {
    const now = new Date("2026-12-20T10:00:00.000Z");
    expect(formatRelativeTime("2026-12-20T09:30:00.000Z", now, "en")).toBe("30 minutes ago");
    expect(formatRelativeTime("2026-12-20T10:05:00.000Z", now, "en")).toBe("in 5 minutes");
    expect(formatRelativeTime("not-a-date", now, "en")).toBe("—");
  });

  it("formats coordinates, currency, and guards invalid numbers", () => {
    expect(formatCoordinates([90.3956, 23.7389])).toBe("23.7389°N, 90.3956°E");
    expect(formatCurrencyBdt(100, "en")).toBe("৳100");
    expect(formatDistance(Number.NaN, "km", "en")).toBe("—");
  });
});

describe("geo helpers", () => {
  it("computes haversine distance with reasonable accuracy", () => {
    const distance = haversineKm([90.3956, 23.7389], [90.3895, 23.7562]);
    expect(distance).toBeGreaterThan(1.7);
    expect(distance).toBeLessThan(2.2);
    expect(haversineKm([90.3956, 23.7389], [90.3956, 23.7389])).toBe(0);
  });

  it("interpolates coordinates inclusively and validates coordinates", () => {
    const line = interpolateCoordinates([90, 23], [91, 24], 4);
    expect(line).toHaveLength(5);
    expect(line[0]).toEqual([90, 23]);
    expect(line[4]).toEqual([91, 24]);
    expect(isValidCoordinates([90, 23])).toBe(true);
    expect(isValidCoordinates([200, 23])).toBe(false);
    expect(isValidCoordinates("nope")).toBe(false);
  });
});
