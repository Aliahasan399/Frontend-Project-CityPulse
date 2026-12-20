export type CityId = "dhaka";

export interface City {
  id: CityId;
  name: string;
  nameBn: string;
  country: string;
  countryBn: string;
  timezone: string;
  center: [number, number];
  defaultZoom: number;
  regionLabel: string;
  isAvailable: boolean;
  note?: string;
}

export type DataStatus =
  | "live"
  | "delayed"
  | "scheduled"
  | "historical"
  | "estimated"
  | "simulated"
  | "unavailable";

export type DataMode = "live" | "demo";

export interface SourceMeta {
  id: string;
  provider: string;
  dataset: string;
  sourceUrl: string;
  observedAt: string | null;
  retrievedAt: string | null;
  updatedAt?: string | null;
  updateInterval: string;
  status: DataStatus;
  geographicCoverage: string;
  units?: Record<string, string>;
  attribution: string;
  license: string;
  notes?: string;
}

export type MapStyleId = "liberty" | "dark" | "voyager";

export type MapLayerId =
  | "traffic"
  | "metro"
  | "busStops"
  | "busRoutes"
  | "airStations"
  | "incidents"
  | "roadworks"
  | "services"
  | "saved"
  | "places";

export type TravelMode = "walk" | "cycle" | "bus" | "metro" | "train" | "car";

export type JourneyPreference =
  | "fastest"
  | "cheapest"
  | "fewest-transfers"
  | "least-walking"
  | "step-free"
  | "lowest-emissions";

export type DistanceUnit = "km" | "mi";
export type TemperatureUnit = "c" | "f";

export type DashboardWidgetId =
  | "map"
  | "alerts"
  | "air"
  | "weather"
  | "travel"
  | "transit"
  | "commute"
  | "nearby";

export interface DashboardWidgetPreference {
  id: DashboardWidgetId;
  visible: boolean;
}

export type Coordinates = [number, number]; // [longitude, latitude]

export type Severity = "low" | "moderate" | "high" | "critical";

export interface AirQualityStation {
  id: string;
  name: string;
  nameBn?: string;
  area: string;
  coordinates: Coordinates;
  isDemo: boolean;
}

export interface PollutantReadings {
  usAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  so2: number | null;
  co: number | null;
  o3: number | null;
}

export interface HourlySeriesPoint {
  time: string;
  value: number;
}

export interface AirQualitySnapshot {
  station: AirQualityStation;
  current: PollutantReadings;
  hourlyAqi: HourlySeriesPoint[];
  hourlyPm25: HourlySeriesPoint[];
  observedAt: string | null;
  retrievedAt: string;
  meta: SourceMeta;
}

export type WeatherCondition =
  | "clear"
  | "partly-cloudy"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "heavy-rain"
  | "thunderstorm"
  | "snow";

export interface WeatherCurrent {
  temperatureC: number;
  feelsLikeC: number;
  humidityPct: number;
  precipitationMm: number;
  windSpeedKph: number;
  windDirectionDeg: number;
  visibilityM: number | null;
  weatherCode: number;
  condition: WeatherCondition;
  observedAt: string;
}

export interface WeatherHourlyPoint {
  time: string;
  temperatureC: number;
  precipitationProbabilityPct: number;
  weatherCode: number;
  condition: WeatherCondition;
}

export interface WeatherDailyPoint {
  date: string;
  weatherCode: number;
  condition: WeatherCondition;
  maxC: number;
  minC: number;
  precipitationProbabilityPct: number;
  sunrise: string | null;
  sunset: string | null;
}

export interface WeatherSnapshot {
  location: {
    name: string;
    coordinates: Coordinates;
  };
  current: WeatherCurrent;
  hourly: WeatherHourlyPoint[];
  daily: WeatherDailyPoint[];
  retrievedAt: string;
  meta: SourceMeta;
}

export type TransitMode = "metro" | "bus" | "train";

export interface TransitStop {
  id: string;
  name: string;
  nameBn?: string;
  area: string;
  coordinates: Coordinates;
  modes: TransitMode[];
  isInterchange?: boolean;
  stepFree?: boolean;
}

export interface TransitRoute {
  id: string;
  code: string;
  name: string;
  nameBn?: string;
  operator: string;
  mode: TransitMode;
  color: string;
  summary: string;
  stopIds: string[];
  headwayMinutes: number;
  firstService: string;
  lastService: string;
  fareMin: number;
  fareMax: number;
  isDemo: boolean;
  meta: SourceMeta;
}

export type TrafficSeverity = "low" | "moderate" | "heavy" | "severe";

export interface TrafficCorridor {
  id: string;
  name: string;
  nameBn?: string;
  from: string;
  to: string;
  coordinates: Coordinates[];
  lengthKm: number;
  freeFlowSpeedKph: number;
  freeFlowMinutes: number;
  baseSpeedKph: number;
  hourlyIndex: number[]; // 24 values, 0-100 congestion index
  isDemo: boolean;
  meta: SourceMeta;
}

export interface TrafficReading {
  corridorId: string;
  hour: number;
  index: number;
  avgSpeedKph: number;
  travelMinutes: number;
  freeFlowMinutes: number;
  severity: TrafficSeverity;
  observedAt: string | null;
  meta: SourceMeta;
}

export type AlertCategory =
  | "accident"
  | "obstruction"
  | "construction"
  | "closure"
  | "transport"
  | "weather"
  | "environment"
  | "public-service";

export interface CityAlert {
  id: string;
  title: string;
  titleBn?: string;
  summary: string;
  description: string;
  category: AlertCategory;
  severity: Severity;
  area: string;
  coordinates: Coordinates | null;
  affectedRadiusM: number | null;
  startedAt: string;
  updatedAt: string;
  sourceLabel: string;
  sourceUrl: string | null;
  isDemo: boolean;
  meta: SourceMeta;
}

export interface LocalReport {
  id: string;
  category: AlertCategory;
  description: string;
  locationLabel: string;
  coordinates: Coordinates | null;
  photoDataUrl: string | null;
  occurredAt: string;
  createdAt: string;
}

export type PlaceCategory =
  | "hospital"
  | "pharmacy"
  | "police"
  | "fire_station"
  | "bus_stop"
  | "rail_station"
  | "parking"
  | "public_space";

export interface EssentialPlace {
  id: string;
  name: string;
  category: PlaceCategory;
  area: string;
  coordinates: Coordinates;
  source: "osm" | "demo";
  osmUrl?: string;
  tags?: Record<string, string>;
}

export interface NearbyResult {
  center: Coordinates;
  centerLabel: string;
  radiusM: number;
  places: EssentialPlace[];
  retrievedAt: string;
  meta: SourceMeta;
}

export interface GazetteerPlace {
  id: string;
  name: string;
  nameBn?: string;
  area: string;
  coordinates: Coordinates;
  aliases?: string[];
  kind: "area" | "landmark" | "station";
}

export interface SavedPlace {
  id: string;
  name: string;
  area: string;
  coordinates: Coordinates;
  category: "home" | "work" | "favorite";
  createdAt: string;
}

export type JourneyLegMode = "walk" | "cycle" | "car" | "bus" | "metro" | "train";

export interface JourneyLeg {
  mode: JourneyLegMode;
  fromName: string;
  toName: string;
  fromCoordinates: Coordinates;
  toCoordinates: Coordinates;
  durationMinutes: number;
  distanceKm: number;
  routeId?: string;
  routeLabel?: string;
  routeColor?: string;
  stops?: number;
  fareBdt?: number;
  headwayMinutes?: number;
  instruction: string;
  geometry?: Coordinates[];
  emissionsGrams?: number;
}

export interface JourneyOption {
  id: string;
  label: string;
  summary: string;
  modes: JourneyLegMode[];
  legs: JourneyLeg[];
  departureTime: string; // HH:mm
  arrivalTime: string; // HH:mm, may roll past midnight
  arrivalDayOffset: number;
  durationMinutes: number;
  fareBdt: number;
  walkingKm: number;
  cyclingKm: number;
  distanceKm: number;
  transfers: number;
  stops: number;
  emissionsGrams: number;
  isDemo: true;
  warnings: string[];
  assumptions: string[];
  sourceMeta: SourceMeta;
}

export interface SavedJourney {
  id: string;
  originId: string;
  originName: string;
  destinationId: string;
  destinationName: string;
  preference: JourneyPreference;
  modes: TravelMode[];
  option: JourneyOption;
  note: string;
  savedAt: string;
}

export interface FavoriteRecord {
  key: string; // `${kind}:${id}`
  kind: "stop" | "route" | "corridor" | "alert";
  entityId: string;
  createdAt: string;
}

export interface DismissedAlertRecord {
  id: string;
  dismissedAt: string;
}

export interface CommuteConfig {
  fromId: string;
  toId: string;
  modes: TravelMode[];
  daysPerWeek: number;
}

export interface RecentSearch {
  id: string;
  label: string;
  subtitle?: string;
  href: string;
  query?: string;
  coordinates?: Coordinates;
  at: number;
}

export interface RecentLocation {
  id: string;
  name: string;
  area: string;
  coordinates: Coordinates;
  at: number;
}
