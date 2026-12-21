import { describe, expect, it } from "vitest";
import { ProviderError } from "@/lib/providers/errors";
import { normalizeOpenMeteoWeather } from "@/lib/providers/weather";
import { normalizeOpenMeteoAirQuality } from "@/lib/providers/air-quality";
import {
  buildNominatimNearbyUrl,
  buildOverpassQuery,
  normalizeNominatimNearby,
  normalizeOverpassNearby,
} from "@/lib/providers/nearby";

const weatherPayload = {
  latitude: 23.8103,
  longitude: 90.4125,
  timezone: "Asia/Dhaka",
  current: {
    time: "2026-12-20T09:30",
    temperature_2m: 21.4,
    relative_humidity_2m: 64,
    apparent_temperature: 20.9,
    precipitation: 0,
    weather_code: 2,
    wind_speed_10m: 8.5,
    wind_direction_10m: 310,
    visibility: 6400,
  },
  hourly: {
    time: ["2026-12-20T08:00", "2026-12-20T09:00", "2026-12-20T10:00", "2026-12-20T11:00"],
    temperature_2m: [19.2, 20.4, 22.1, 23.4],
    precipitation_probability: [5, 10, 20, 30],
    weather_code: [1, 2, 2, 3],
  },
  daily: {
    time: ["2026-12-20", "2026-12-21"],
    weather_code: [2, 3],
    temperature_2m_max: [24.1, 23.2],
    temperature_2m_min: [13.0, 12.8],
    precipitation_probability_max: [30, 20],
    sunrise: ["2026-12-20T06:36", "2026-12-21T06:36"],
    sunset: ["2026-12-20T17:16", "2026-12-21T17:16"],
  },
};

const airPayload = {
  latitude: 23.8103,
  longitude: 90.4125,
  timezone: "Asia/Dhaka",
  current: {
    time: "2026-12-20T09:00",
    us_aqi: 154,
    pm2_5: 60.2,
    pm10: 95.1,
    carbon_monoxide: 710,
    nitrogen_dioxide: 28,
    sulphur_dioxide: 7,
    ozone: 51,
  },
  hourly: {
    time: ["2026-12-20T08:00", "2026-12-20T09:00", "2026-12-20T10:00"],
    us_aqi: [150, 154, null],
    pm2_5: [58, 60.2, 62],
    pm10: [92, 95.1, 97],
  },
};

describe("Open-Meteo adapters", () => {
  it("normalizes weather JSON into the domain model", () => {
    const snapshot = normalizeOpenMeteoWeather(weatherPayload, {
      coordinates: [90.4125, 23.8103],
      locationName: "Dhaka",
      retrievedAt: new Date("2026-12-20T03:35:00.000Z"),
    });
    expect(snapshot.current.temperatureC).toBe(21.4);
    expect(snapshot.current.condition).toBe("partly-cloudy");
    expect(snapshot.hourly).toHaveLength(3);
    expect(snapshot.hourly[0]?.time).toBe("2026-12-20T09:00");
    expect(snapshot.daily).toHaveLength(2);
    expect(snapshot.daily[0]?.maxC).toBe(24.1);
    expect(snapshot.current.observedAt).toBe("2026-12-20T03:30:00.000Z");
    expect(snapshot.meta.status).toBe("live");
    expect(snapshot.meta.provider).toContain("Open-Meteo");
  });

  it("normalizes air-quality JSON and preserves nulls for missing pollutants", () => {
    const snapshot = normalizeOpenMeteoAirQuality(
      { ...airPayload, current: { ...airPayload.current, sulphur_dioxide: null } },
      {
        coordinates: [90.4125, 23.8103],
        stationName: "Dhaka",
        retrievedAt: new Date("2026-12-20T03:35:00.000Z"),
      },
    );
    expect(snapshot.current.usAqi).toBe(154);
    expect(snapshot.current.so2).toBeNull();
    expect(snapshot.current.pm25).toBeCloseTo(60.2, 5);
    expect(snapshot.hourlyAqi).toHaveLength(2);
    expect(snapshot.hourlyAqi[1]?.value).toBe(154);
    expect(snapshot.station.isDemo).toBe(false);
    expect(snapshot.meta.status).toBe("live");
  });

  it("rejects invalid provider payloads with a validation ProviderError", () => {
    expect(() =>
      normalizeOpenMeteoWeather({ nope: true }, { coordinates: [90, 23], locationName: "Dhaka" }),
    ).toThrowError(ProviderError);
    try {
      normalizeOpenMeteoAirQuality({}, { coordinates: [90, 23] });
      throw new Error("expected validation error");
    } catch (error) {
      expect(error).toBeInstanceOf(ProviderError);
      expect((error as ProviderError).kind).toBe("validation");
    }
  });
});

describe("Overpass adapter", () => {
  it("builds a bounded, category-specific Overpass query", () => {
    const query = buildOverpassQuery("hospital", [90.3956, 23.7389], 999999);
    expect(query).toContain('["amenity"="hospital"]');
    expect(query).toContain("(around:8000,23.73890,90.39560)");
    expect(query).toContain("out center 35;");
    expect(buildOverpassQuery("pharmacy", [90, 23], 5)).toContain("(around:250,");
  });

  it("normalizes Overpass elements with node, center, and unnamed fallbacks", () => {
    const result = normalizeOverpassNearby(
      {
        osm3s: { timestamp_osm_base: "2026-12-20T03:00:00Z" },
        elements: [
          { type: "node", id: 1, lat: 23.74, lon: 90.39, tags: { name: "City Hospital", amenity: "hospital" } },
          { type: "way", id: 2, center: { lat: 23.75, lon: 90.4 }, tags: { amenity: "hospital" } },
          { type: "node", id: 3, tags: { name: "No coordinates" } },
        ],
      },
      {
        category: "hospital",
        center: [90.3956, 23.7389],
        centerLabel: "Shahbagh",
        radiusM: 3000,
        retrievedAt: new Date("2026-12-20T03:01:00.000Z"),
      },
    );
    expect(result.places).toHaveLength(2);
    expect(result.places[0]).toMatchObject({
      name: "City Hospital",
      category: "hospital",
      source: "osm",
      coordinates: [90.39, 23.74],
      osmUrl: "https://www.openstreetmap.org/node/1",
    });
    expect(result.places[1]?.name).toBe("Unnamed hospital");
    expect(result.meta.observedAt).toBe("2026-12-20T03:00:00.000Z");
    expect(result.meta.status).toBe("delayed");
  });

  it("builds a bounded, category-specific Nominatim fallback URL", () => {
    const url = buildNominatimNearbyUrl("pharmacy", [90.3956, 23.7389], 3000);
    expect(url.origin + url.pathname).toBe("https://nominatim.openstreetmap.org/search");
    expect(url.searchParams.get("amenity")).toBe("pharmacy");
    expect(url.searchParams.get("bounded")).toBe("1");
    expect(url.searchParams.get("limit")).toBe("20");
    const [west, south, east, north] = (url.searchParams.get("viewbox") ?? "").split(",").map(Number);
    expect(west).toBeLessThan(90.3956);
    expect(east).toBeGreaterThan(90.3956);
    expect(south).toBeLessThan(23.7389);
    expect(north).toBeGreaterThan(23.7389);
  });

  it("normalizes fallback results and filters out places beyond the chosen radius", () => {
    const result = normalizeNominatimNearby(
      [
        {
          place_id: 10,
          lat: "23.7395",
          lon: "90.396",
          name: "Apon Pharmacy",
          display_name: "Apon Pharmacy, Shahbagh, Dhaka",
          osm_type: "node",
          osm_id: 123,
          address: { suburb: "Shahbagh", city: "Dhaka" },
        },
        {
          place_id: 11,
          lat: "23.8000",
          lon: "90.4500",
          display_name: "Far Away Pharmacy, Dhaka",
        },
      ],
      {
        category: "pharmacy",
        center: [90.3956, 23.7389],
        centerLabel: "Shahbagh",
        radiusM: 2000,
        retrievedAt: new Date("2026-12-20T03:01:00.000Z"),
      },
    );
    expect(result.places).toHaveLength(1);
    expect(result.places[0]).toMatchObject({
      name: "Apon Pharmacy",
      area: "Shahbagh",
      category: "pharmacy",
      source: "osm",
      osmUrl: "https://www.openstreetmap.org/node/123",
    });
    expect(result.meta.id).toBe("osm-nominatim-nearby");
    expect(result.meta.observedAt).toBeNull();
    expect(result.meta.status).toBe("delayed");
  });

  it("throws a validation error for malformed Nominatim responses", () => {
    expect(() =>
      normalizeNominatimNearby(
        { not: "an array" },
        { category: "pharmacy", center: [90, 23], centerLabel: "Dhaka", radiusM: 2000 },
      ),
    ).toThrowError(ProviderError);
  });

  it("throws a validation error for malformed Overpass responses", () => {
    expect(() =>
      normalizeOverpassNearby(
        { elements: "bad" },
        { category: "pharmacy", center: [90, 23], centerLabel: "Dhaka", radiusM: 2000 },
      ),
    ).toThrowError(ProviderError);
  });
});
