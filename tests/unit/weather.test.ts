import { describe, expect, it } from "vitest";
import {
  getTravelConsiderations,
  getWeatherConditionInfo,
  maxPrecipProbability,
  weatherCodeToCondition,
  windDirectionLabel,
} from "@/lib/weather";
import { getDemoWeatherSnapshot } from "@/data/demo/weather";

describe("weather helpers", () => {
  it("maps WMO codes to normalized conditions", () => {
    expect(weatherCodeToCondition(0)).toBe("clear");
    expect(weatherCodeToCondition(2)).toBe("partly-cloudy");
    expect(weatherCodeToCondition(3)).toBe("cloudy");
    expect(weatherCodeToCondition(45)).toBe("fog");
    expect(weatherCodeToCondition(51)).toBe("drizzle");
    expect(weatherCodeToCondition(63)).toBe("rain");
    expect(weatherCodeToCondition(65)).toBe("heavy-rain");
    expect(weatherCodeToCondition(95)).toBe("thunderstorm");
    expect(weatherCodeToCondition(71)).toBe("snow");
    expect(weatherCodeToCondition(999)).toBe("cloudy");
  });

  it("labels wind directions in eight sectors", () => {
    expect(windDirectionLabel(0)).toBe("N");
    expect(windDirectionLabel(90)).toBe("E");
    expect(windDirectionLabel(225)).toBe("SW");
    expect(windDirectionLabel(359)).toBe("N");
  });

  it("generates a 24-hour and 7-day demo forecast deterministically", () => {
    const now = new Date("2026-12-20T06:00:00.000Z");
    const snapshot = getDemoWeatherSnapshot(now);
    expect(snapshot.hourly).toHaveLength(24);
    expect(snapshot.daily).toHaveLength(7);
    expect(snapshot.current.weatherCode).toBe(2);
    expect(getWeatherConditionInfo(snapshot.current.condition).label).toBe("Partly cloudy");
    expect(snapshot.meta.status).toBe("simulated");
    expect(getDemoWeatherSnapshot(now)).toEqual(snapshot);
  });

  it("derives rain, visibility, and heat travel considerations from forecast values", () => {
    const base = getDemoWeatherSnapshot(new Date("2026-12-20T06:00:00.000Z"));
    const dry = getTravelConsiderations({
      ...base,
      hourly: base.hourly.map((point) => ({ ...point, precipitationProbabilityPct: 5 })),
      current: { ...base.current, visibilityM: 8000, feelsLikeC: 22, windSpeedKph: 8 },
    });
    expect(dry.map((note) => note.id)).toEqual(["clear"]);

    const wet = getTravelConsiderations({
      ...base,
      hourly: base.hourly.map((point, index) => ({
        ...point,
        precipitationProbabilityPct: index < 12 ? 80 : 5,
      })),
      current: { ...base.current, visibilityM: 1500, feelsLikeC: 38, windSpeedKph: 40 },
    });
    const ids = wet.map((note) => note.id);
    expect(ids).toContain("rain-likely");
    expect(ids).toContain("low-visibility");
    expect(ids).toContain("heat");
    expect(ids).toContain("wind");
    expect(wet.length).toBeLessThanOrEqual(4);
  });

  it("computes maximum precipitation probability", () => {
    expect(maxPrecipProbability([{ precipitationProbabilityPct: 10 }, { precipitationProbabilityPct: 55 }])).toBe(55);
    expect(maxPrecipProbability([])).toBe(0);
  });
});
