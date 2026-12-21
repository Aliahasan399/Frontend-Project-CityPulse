import { describe, expect, it } from "vitest";
import {
  ALL_TRAVEL_MODES,
  formatClockMinutes,
  planJourneys,
} from "@/lib/routing";

const NOW = new Date("2026-12-20T03:00:00.000Z"); // 09:00 in Dhaka

function plan(overrides: Partial<Parameters<typeof planJourneys>[0]> = {}) {
  return planJourneys({
    originId: "uttara-north",
    destinationId: "motijheel",
    departureTime: "09:00",
    modes: ALL_TRAVEL_MODES,
    preference: "fastest",
    now: NOW,
    ...overrides,
  });
}

describe("demo journey planner", () => {
  it("formats clock minutes across midnight", () => {
    expect(formatClockMinutes(9 * 60 + 7)).toEqual({ time: "09:07", dayOffset: 0 });
    expect(formatClockMinutes(23 * 60 + 50 + 25)).toEqual({ time: "00:15", dayOffset: 1 });
    expect(formatClockMinutes(-5)).toEqual({ time: "00:00", dayOffset: 0 });
  });

  it("returns options for a metro corridor trip", () => {
    const options = plan();
    expect(options.length).toBeGreaterThanOrEqual(2);
    expect(options.length).toBeLessThanOrEqual(4);
    for (const option of options) {
      expect(option.isDemo).toBe(true);
      expect(option.legs.length).toBeGreaterThan(0);
      expect(option.durationMinutes).toBeGreaterThan(0);
      expect(option.sourceMeta.status).toBe("simulated");
      expect(option.arrivalTime).toMatch(/^\d{2}:\d{2}$/);
      expect(option.warnings).toBeInstanceOf(Array);
      expect(option.assumptions.length).toBeGreaterThan(2);
    }
    const metro = options.find((option) => option.modes.includes("metro"));
    expect(metro).toBeDefined();
    expect(metro?.label).toContain("M6");
    expect(metro?.transfers).toBe(0);
    expect(metro?.warnings.join(" ")).toContain("Line 6");
    expect(metro?.durationMinutes).toBe(67);
  });

  it("produces arrival time consistent with duration and departure", () => {
    for (const option of plan()) {
      const [hours, minutes] = option.departureTime.split(":").map(Number);
      const departure = (hours ?? 0) * 60 + (minutes ?? 0);
      const arrival = formatClockMinutes(departure + option.durationMinutes);
      expect(option.arrivalTime).toBe(arrival.time);
      expect(option.arrivalDayOffset).toBe(arrival.dayOffset);
    }
  });

  it("respects enabled modes for direct options", () => {
    const walkOnly = plan({ modes: ["walk"] });
    expect(walkOnly).toHaveLength(1);
    expect(walkOnly[0]?.modes).toEqual(["walk"]);
    expect(walkOnly[0]?.fareBdt).toBe(0);
    expect(walkOnly[0]?.emissionsGrams).toBe(0);
    expect(walkOnly[0]?.walkingKm).toBeGreaterThan(0);

    const carOnly = plan({ modes: ["car"] });
    expect(carOnly).toHaveLength(1);
    expect(carOnly[0]?.modes).toEqual(["car"]);
    expect(carOnly[0]?.fareBdt).toBeGreaterThan(0);
    expect(carOnly[0]?.emissionsGrams).toBeGreaterThan(0);

    const cycleOnly = plan({ modes: ["cycle"] });
    expect(cycleOnly).toHaveLength(1);
    expect(cycleOnly[0]?.cyclingKm).toBeGreaterThan(0);
  });

  it("ranks the cheapest preference toward low fare and lower emissions toward cleaner options", () => {
    const cheapest = plan({ preference: "cheapest" });
    const fewestTransfers = plan({ preference: "fewest-transfers" });
    const lowestEmissions = plan({ preference: "lowest-emissions" });
    expect(cheapest.length).toBeGreaterThan(0);
    expect(fewestTransfers[0]?.transfers).toBeLessThanOrEqual(1);
    const bestEmissions = lowestEmissions[0];
    const anyCar = lowestEmissions.find((option) => option.modes.includes("car"));
    if (bestEmissions && anyCar) {
      expect(bestEmissions.emissionsGrams).toBeLessThanOrEqual(anyCar.emissionsGrams);
    }
  });

  it("finds a cross-mode or bus journey where metro does not go", () => {
    const options = plan({
      originId: "shahbagh",
      destinationId: "gulshan-2",
      departureTime: "10:00",
      modes: ["walk", "bus"],
      preference: "fastest",
    });
    expect(options.length).toBeGreaterThan(0);
    expect(options.every((option) => option.modes.every((mode) => ["walk", "bus"].includes(mode)))).toBe(true);
  });

  it("returns an explicit step-free candidate when stops allow it", () => {
    const options = plan({ preference: "step-free" });
    const stepFree = options.find((option) => option.warnings.some((warning) => warning.includes("step-free")));
    expect(stepFree).toBeDefined();
    expect(stepFree?.modes.some((mode) => ["metro", "train"].includes(mode))).toBe(true);
  });

  it("returns no options for the same origin and destination or invalid ids", () => {
    expect(plan({ destinationId: "uttara-north" })).toEqual([]);
    expect(plan({ originId: "does-not-exist" })).toEqual([]);
  });

  it("applies peak-hour traffic penalties to car estimates", () => {
    const offPeak = plan({ modes: ["car"], departureTime: "03:00" });
    const peak = plan({ modes: ["car"], departureTime: "18:00" });
    expect(peak[0]?.durationMinutes).toBeGreaterThan(offPeak[0]?.durationMinutes ?? 0);
    expect(peak[0]?.warnings.length).toBeGreaterThan(0);
  });
});
