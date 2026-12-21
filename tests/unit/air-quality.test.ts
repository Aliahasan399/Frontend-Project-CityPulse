import { describe, expect, it } from "vitest";
import {
  aqiGaugeFraction,
  availablePollutants,
  getAqiCategory,
  maxPollutantValue,
  POLLUTANTS,
} from "@/lib/air-quality";
import {
  getDemoAirQualitySnapshot,
  getDemoAirQualityStations,
} from "@/data/demo/air-quality";

const NOW = new Date("2026-12-20T06:00:00.000Z");

describe("AQI categories and demo air quality", () => {
  it("maps every US AQI band at its boundaries", () => {
    expect(getAqiCategory(0).key).toBe("good");
    expect(getAqiCategory(50).key).toBe("good");
    expect(getAqiCategory(51).key).toBe("moderate");
    expect(getAqiCategory(100).key).toBe("moderate");
    expect(getAqiCategory(101).key).toBe("usg");
    expect(getAqiCategory(150).key).toBe("usg");
    expect(getAqiCategory(151).key).toBe("unhealthy");
    expect(getAqiCategory(200).key).toBe("unhealthy");
    expect(getAqiCategory(201).key).toBe("very-unhealthy");
    expect(getAqiCategory(300).key).toBe("very-unhealthy");
    expect(getAqiCategory(301).key).toBe("hazardous");
    expect(getAqiCategory(900).key).toBe("hazardous");
  });

  it("handles missing AQI safely and clamps gauge fraction", () => {
    expect(getAqiCategory(null).key).toBe("good");
    expect(aqiGaugeFraction(-10)).toBe(0);
    expect(aqiGaugeFraction(150)).toBeCloseTo(0.5, 5);
    expect(aqiGaugeFraction(900)).toBe(1);
  });

  it("generates deterministic seven-day hourly demo history per station", () => {
    const stations = getDemoAirQualityStations();
    expect(stations.length).toBeGreaterThanOrEqual(6);
    const first = getDemoAirQualitySnapshot("farmgate", NOW);
    const second = getDemoAirQualitySnapshot("farmgate", NOW);
    expect(first.current).toEqual(second.current);
    expect(first.hourlyAqi).toHaveLength(168);
    expect(first.hourlyPm25).toHaveLength(168);
    expect(first.current.usAqi).toBe(first.hourlyAqi[167]?.value);
    expect(first.hourlyAqi.every((point) => point.value >= 42 && point.value <= 280)).toBe(true);
    expect(first.meta.status).toBe("simulated");
    expect(first.station.isDemo).toBe(true);
  });

  it("produces different readings for different stations", () => {
    const farmgate = getDemoAirQualitySnapshot("farmgate", NOW);
    const uttara = getDemoAirQualitySnapshot("uttara", NOW);
    expect(farmgate.current.usAqi).not.toBe(uttara.current.usAqi);
  });

  it("only lists pollutants that are actually present", () => {
    const readings = {
      usAqi: 88,
      pm25: 31,
      pm10: null,
      no2: 12,
      so2: null,
      co: null,
      o3: null,
    };
    const available = availablePollutants(readings);
    expect(available.map((item) => item.key)).toEqual(["pm25", "no2"]);
    expect(maxPollutantValue(readings)).toBe(31);
    expect(POLLUTANTS).toHaveLength(6);
  });
});
