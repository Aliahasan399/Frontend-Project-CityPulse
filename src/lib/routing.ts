import { GAZETTEER_BY_ID } from "@/data/gazetteer";
import { getDemoTrafficCorridors } from "@/data/demo/traffic";
import { DEMO_STOPS, DEMO_STOPS_BY_ID, getDemoTransitRoutes } from "@/data/demo/transit";
import { citywideHourlyProfile } from "@/lib/traffic";
import { haversineKm, interpolateCoordinates } from "@/lib/geo";
import { SOURCES, sourceWithRuntime } from "@/data/sources";
import type {
  Coordinates,
  GazetteerPlace,
  JourneyLeg,
  JourneyLegMode,
  JourneyOption,
  JourneyPreference,
  TransitMode,
  TransitRoute,
  TravelMode,
} from "@/types/domain";

export const ALL_TRAVEL_MODES: TravelMode[] = ["walk", "cycle", "bus", "metro", "train", "car"];
export const TRANSIT_TRAVEL_MODES: TransitMode[] = ["bus", "metro", "train"];

export const JOURNEY_PREFERENCES: JourneyPreference[] = [
  "fastest",
  "cheapest",
  "fewest-transfers",
  "least-walking",
  "step-free",
  "lowest-emissions",
];

export const MODE_COLORS: Record<JourneyLegMode, string> = {
  walk: "#8FD3C8",
  cycle: "#4CC9B5",
  bus: "#F5B544",
  metro: "#2BB3A3",
  train: "#EF6F6C",
  car: "#C792EA",
};

export const EMISSIONS_G_PER_KM: Record<JourneyLegMode, number> = {
  walk: 0,
  cycle: 0,
  bus: 65,
  metro: 35,
  train: 45,
  car: 170,
};

export const ROUTING_ASSUMPTIONS: string[] = [
  "Walking: 4.8 km/h with a 1.28× street-network detour over straight-line distance.",
  "Cycling: 14 km/h with a 1.35× detour; car: 26 km/h free-flow with a 1.4× detour, reduced by the demo citywide congestion index for the chosen hour.",
  "Transit wait: half of the demonstration headway. Line 6 uses its demo disruption interval of 12 minutes.",
  "Fares are illustrative BDT amounts. Car cost is an estimated running cost of 9 BDT/km, not a fare.",
  "Emissions factors (g CO₂e per passenger-km): metro 35, train 45, bus 65, car 170, walking and cycling 0.",
  "Roadworks and service notices are demonstration scenarios, not verified disruption feeds.",
];

const WALK_SPEED_KPH = 4.8;
const CYCLE_SPEED_KPH = 14;
const CAR_FREE_FLOW_KPH = 26;
const RIDE_DETOUR = 1.35;
const MAX_ACCESS_KM = 1.6;
const MAX_TRANSFER_KM = 0.55;
const METRO_LINE_6_DISRUPTED_HEADWAY = 12;
const FARMGATE: Coordinates = [90.3895, 23.7562];

const TRANSIT_SPEED_KPH: Record<TransitMode, number> = {
  metro: 32,
  bus: 15.5,
  train: 30,
};

const TRANSIT_FARE_RATE: Record<TransitMode, number> = {
  metro: 3.2,
  bus: 2.4,
  train: 1.3,
};

interface Edge {
  to: string;
  kind: "walk-access" | "walk-transfer" | "walk-egress" | "ride";
  fromName: string;
  toName: string;
  fromCoordinates: Coordinates;
  toCoordinates: Coordinates;
  mode: JourneyLegMode;
  durationMin: number;
  distanceKm: number;
  fareBdt: number;
  emissionsGrams: number;
  route?: TransitRoute;
  rideStops?: number;
  geometry?: Coordinates[];
  fromStopId?: string;
  toStopId?: string;
}

interface Candidate {
  option: JourneyOption;
  signature: string;
  stepFree: boolean;
}

function walkMinutes(distanceKm: number): number {
  return (distanceKm / WALK_SPEED_KPH) * 60;
}

function effectiveHeadway(route: TransitRoute): number {
  return route.id === "metro-m6" ? METRO_LINE_6_DISRUPTED_HEADWAY : route.headwayMinutes;
}

function transitFare(route: TransitRoute, distanceKm: number): number {
  const raw = route.fareMin + Math.max(0, distanceKm - 1) * TRANSIT_FARE_RATE[route.mode];
  const rounded = Math.round(raw / 5) * 5;
  return Math.min(route.fareMax, Math.max(route.fareMin, rounded));
}

function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 9 * 60;
  return Math.min(23 * 60 + 59, Math.max(0, hours * 60 + minutes));
}

export function formatClockMinutes(totalMinutes: number): { time: string; dayOffset: number } {
  const rounded = Math.max(0, Math.round(totalMinutes));
  const dayOffset = Math.floor(rounded / 1440);
  const withinDay = rounded % 1440;
  const hours = Math.floor(withinDay / 60);
  const minutes = withinDay % 60;
  return {
    time: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
    dayOffset,
  };
}

function buildDirectOption(
  mode: "walk" | "cycle" | "car",
  origin: GazetteerPlace,
  destination: GazetteerPlace,
  departureTime: string,
  departureMinutes: number,
  hour: number,
  congestionIndex: number,
  now: Date,
): Candidate {
  const straightKm = Math.max(0.05, haversineKm(origin.coordinates, destination.coordinates));
  let distanceKm = straightKm * 1.28;
  let speed = WALK_SPEED_KPH;
  let fareBdt = 0;
  if (mode === "cycle") {
    distanceKm = straightKm * 1.35;
    speed = CYCLE_SPEED_KPH;
  } else if (mode === "car") {
    distanceKm = straightKm * 1.4;
    speed = Math.max(7, CAR_FREE_FLOW_KPH * (1 - (congestionIndex / 100) * 0.55));
    fareBdt = Math.round(distanceKm * 9);
  }
  const durationMinutes = Math.max(1, Math.round((distanceKm / speed) * 60));
  const emissionsGrams = Math.round(distanceKm * EMISSIONS_G_PER_KM[mode]);
  const arrival = formatClockMinutes(departureMinutes + durationMinutes);
  const geometry = interpolateCoordinates(origin.coordinates, destination.coordinates, 10);
  const leg: JourneyLeg = {
    mode,
    fromName: origin.name,
    toName: destination.name,
    fromCoordinates: origin.coordinates,
    toCoordinates: destination.coordinates,
    durationMinutes,
    distanceKm: Math.round(distanceKm * 10) / 10,
    fareBdt,
    emissionsGrams,
    instruction:
      mode === "walk"
        ? `Walk from ${origin.name} to ${destination.name}.`
        : mode === "cycle"
          ? `Cycle from ${origin.name} to ${destination.name}.`
          : `Drive from ${origin.name} to ${destination.name} using the demo congestion profile for ${String(hour).padStart(2, "0")}:00.`,
    geometry,
  };
  const labels = { walk: "Walk only", cycle: "Cycle only", car: "Car" } as const;
  const warnings: string[] = [];
  if (mode === "car" && ((hour >= 7 && hour <= 10) || (hour >= 16 && hour <= 20))) {
    warnings.push("Peak-hour demonstration congestion has been applied to the driving estimate.");
  }
  if (
    mode === "car" &&
    Math.min(
      haversineKm(origin.coordinates, FARMGATE),
      haversineKm(destination.coordinates, FARMGATE),
    ) < 2.5
  ) {
    warnings.push("Demo roadworks near Farmgate may add delay on this drive.");
  }
  const summary =
    mode === "walk"
      ? `Walk directly from ${origin.name} to ${destination.name}.`
      : mode === "cycle"
        ? `Cycle directly from ${origin.name} to ${destination.name}.`
        : `Drive directly from ${origin.name} to ${destination.name}. Running cost is an estimate, not a fare.`;
  const option: JourneyOption = {
    id: `direct-${mode}`,
    label: labels[mode],
    summary,
    modes: [mode],
    legs: [leg],
    departureTime,
    arrivalTime: arrival.time,
    arrivalDayOffset: arrival.dayOffset,
    durationMinutes,
    fareBdt,
    walkingKm: mode === "walk" ? Math.round(distanceKm * 10) / 10 : 0,
    cyclingKm: mode === "cycle" ? Math.round(distanceKm * 10) / 10 : 0,
    distanceKm: Math.round(distanceKm * 10) / 10,
    transfers: 0,
    stops: 0,
    emissionsGrams,
    isDemo: true,
    warnings,
    assumptions: ROUTING_ASSUMPTIONS,
    sourceMeta: sourceWithRuntime(SOURCES.demoRouting, {
      observedAt: now.toISOString(),
      retrievedAt: now.toISOString(),
    }),
  };
  return { option, signature: `direct-${mode}`, stepFree: false };
}

function buildGraph(
  origin: GazetteerPlace,
  destination: GazetteerPlace,
  enabledModes: TravelMode[],
  routes: TransitRoute[],
): Map<string, Edge[]> {
  const graph = new Map<string, Edge[]>();
  const addEdge = (from: string, edge: Edge) => {
    const list = graph.get(from) ?? [];
    list.push(edge);
    graph.set(from, list);
  };
  const ORIGIN = "@origin";
  const DEST = "@destination";

  for (const stop of DEMO_STOPS) {
    const toOriginKm = haversineKm(stop.coordinates, origin.coordinates) * 1.28;
    if (toOriginKm <= MAX_ACCESS_KM) {
      const durationMin = toOriginKm < 0.06 ? 0 : Math.max(1, walkMinutes(toOriginKm));
      addEdge(ORIGIN, {
        to: stop.id,
        kind: "walk-access",
        fromName: origin.name,
        toName: stop.name,
        fromCoordinates: origin.coordinates,
        toCoordinates: stop.coordinates,
        mode: "walk",
        durationMin,
        distanceKm: toOriginKm < 0.06 ? 0 : toOriginKm,
        fareBdt: 0,
        emissionsGrams: 0,
        toStopId: stop.id,
      });
    }
    const fromDestKm = haversineKm(stop.coordinates, destination.coordinates) * 1.28;
    if (fromDestKm <= MAX_ACCESS_KM) {
      const durationMin = fromDestKm < 0.06 ? 0 : Math.max(1, walkMinutes(fromDestKm));
      addEdge(stop.id, {
        to: DEST,
        kind: "walk-egress",
        fromName: stop.name,
        toName: destination.name,
        fromCoordinates: stop.coordinates,
        toCoordinates: destination.coordinates,
        mode: "walk",
        durationMin,
        distanceKm: fromDestKm < 0.06 ? 0 : fromDestKm,
        fareBdt: 0,
        emissionsGrams: 0,
        fromStopId: stop.id,
      });
    }
  }

  // Walking transfers between nearby stops (including cross-mode interchanges).
  for (const fromStop of DEMO_STOPS) {
    for (const toStop of DEMO_STOPS) {
      if (fromStop.id === toStop.id) continue;
      const distanceKm = haversineKm(fromStop.coordinates, toStop.coordinates) * 1.28;
      if (distanceKm > MAX_TRANSFER_KM) continue;
      addEdge(fromStop.id, {
        to: toStop.id,
        kind: "walk-transfer",
        fromName: fromStop.name,
        toName: toStop.name,
        fromCoordinates: fromStop.coordinates,
        toCoordinates: toStop.coordinates,
        mode: "walk",
        durationMin: walkMinutes(distanceKm) + 2.5,
        distanceKm,
        fareBdt: 0,
        emissionsGrams: 0,
        fromStopId: fromStop.id,
        toStopId: toStop.id,
      });
    }
  }

  // Ride edges connect every pair of stops along a route in both directions.
  for (const route of routes) {
    if (!enabledModes.includes(route.mode)) continue;
    const stops = route.stopIds
      .map((id) => DEMO_STOPS_BY_ID[id])
      .filter((stop): stop is NonNullable<typeof stop> => Boolean(stop));
    const cumulativeKm: number[] = [0];
    for (let index = 1; index < stops.length; index += 1) {
      const previous = stops[index - 1];
      const current = stops[index];
      if (!previous || !current) continue;
      cumulativeKm.push(
        (cumulativeKm[index - 1] ?? 0) +
          haversineKm(previous.coordinates, current.coordinates) * RIDE_DETOUR,
      );
    }
    const wait = effectiveHeadway(route) / 2;
    for (let i = 0; i < stops.length; i += 1) {
      for (let j = 0; j < stops.length; j += 1) {
        if (i === j) continue;
        const fromStop = stops[i];
        const toStop = stops[j];
        if (!fromStop || !toStop) continue;
        const stopCount = Math.abs(j - i);
        const distanceKm = Math.abs((cumulativeKm[j] ?? 0) - (cumulativeKm[i] ?? 0));
        if (distanceKm <= 0) continue;
        const inVehicleMin = (distanceKm / TRANSIT_SPEED_KPH[route.mode]) * 60 + stopCount * 0.8;
        const slice = stops.slice(Math.min(i, j), Math.max(i, j) + 1).map((stop) => stop.coordinates);
        const geometry = j > i ? slice : [...slice].reverse();
        addEdge(fromStop.id, {
          to: toStop.id,
          kind: "ride",
          fromName: fromStop.name,
          toName: toStop.name,
          fromCoordinates: fromStop.coordinates,
          toCoordinates: toStop.coordinates,
          mode: route.mode,
          durationMin: inVehicleMin + wait,
          distanceKm,
          fareBdt: transitFare(route, distanceKm),
          emissionsGrams: distanceKm * EMISSIONS_G_PER_KM[route.mode],
          route,
          rideStops: stopCount,
          geometry,
          fromStopId: fromStop.id,
          toStopId: toStop.id,
        });
      }
    }
  }

  return graph;
}

function edgeCost(edge: Edge, preference: JourneyPreference): number {
  const isRide = edge.kind === "ride";
  const walkingTime = edge.kind.startsWith("walk") ? edge.durationMin : 0;
  switch (preference) {
    case "fastest":
      return edge.durationMin + edge.fareBdt * 0.03;
    case "cheapest":
      return edge.fareBdt * 2.2 + edge.durationMin * 0.35 + (isRide ? 1 : 0);
    case "fewest-transfers":
      return edge.durationMin + (isRide ? 22 : 0) + walkingTime * 0.8;
    case "least-walking":
      return edge.durationMin + walkingTime * 3.2 + (isRide ? 1.5 : 0);
    case "step-free":
      return edge.durationMin + walkingTime * 1.5;
    case "lowest-emissions":
      return edge.durationMin * 0.8 + edge.emissionsGrams * 0.06 + edge.fareBdt * 0.35;
  }
}

function stopAllowsStepFree(stopId: string | undefined): boolean {
  return stopId !== undefined && DEMO_STOPS_BY_ID[stopId]?.stepFree === true;
}

function edgeAllowed(edge: Edge, stepFreeOnly: boolean): boolean {
  if (!stepFreeOnly) return true;
  if (edge.kind === "walk-access") return stopAllowsStepFree(edge.toStopId);
  if (edge.kind === "walk-egress") return stopAllowsStepFree(edge.fromStopId);
  if (edge.kind === "walk-transfer") {
    return stopAllowsStepFree(edge.fromStopId) && stopAllowsStepFree(edge.toStopId);
  }
  return true;
}

function runDijkstra(
  graph: Map<string, Edge[]>,
  preference: JourneyPreference,
  stepFreeOnly: boolean,
): Edge[] | null {
  const ORIGIN = "@origin";
  const DEST = "@destination";
  const distances = new Map<string, number>([[ORIGIN, 0]]);
  const previous = new Map<string, { node: string; edge: Edge }>();
  const visited = new Set<string>();
  const nodes = new Set<string>([ORIGIN, ...graph.keys()]);
  for (const edges of graph.values()) {
    for (const edge of edges) nodes.add(edge.to);
  }

  while (true) {
    let current: string | null = null;
    let currentDistance = Number.POSITIVE_INFINITY;
    for (const node of nodes) {
      if (visited.has(node)) continue;
      const distance = distances.get(node) ?? Number.POSITIVE_INFINITY;
      if (distance < currentDistance) {
        current = node;
        currentDistance = distance;
      }
    }
    if (current === null) break;
    if (current === DEST) break;
    visited.add(current);

    const edges = graph.get(current) ?? [];
    for (const edge of edges) {
      if (!edgeAllowed(edge, stepFreeOnly)) continue;
      const tentative = currentDistance + edgeCost(edge, preference);
      if (tentative < (distances.get(edge.to) ?? Number.POSITIVE_INFINITY)) {
        distances.set(edge.to, tentative);
        previous.set(edge.to, { node: current, edge });
      }
    }
  }

  if (!previous.has(DEST)) return null;
  const path: Edge[] = [];
  let cursor = DEST;
  while (cursor !== ORIGIN) {
    const entry = previous.get(cursor);
    if (!entry) return null;
    path.unshift(entry.edge);
    cursor = entry.node;
  }
  return path;
}

function mergeWalkingLegs(legs: JourneyLeg[]): JourneyLeg[] {
  const merged: JourneyLeg[] = [];
  for (const leg of legs) {
    const last = merged[merged.length - 1];
    if (last && last.mode === "walk" && leg.mode === "walk") {
      const geometry = [...(last.geometry ?? []), ...(leg.geometry ?? [leg.toCoordinates])];
      merged[merged.length - 1] = {
        ...last,
        toName: leg.toName,
        toCoordinates: leg.toCoordinates,
        durationMinutes: last.durationMinutes + leg.durationMinutes,
        distanceKm: last.distanceKm + leg.distanceKm,
        instruction: `Walk from ${last.fromName} to ${leg.toName}.`,
        geometry,
      };
    } else {
      merged.push(leg);
    }
  }
  return merged;
}

function pathToLegs(path: Edge[], origin: GazetteerPlace, destination: GazetteerPlace): JourneyLeg[] {
  const legs: JourneyLeg[] = [];
  for (const edge of path) {
    if (edge.kind === "ride" && edge.route) {
      const wait = effectiveHeadway(edge.route) / 2;
      const route = edge.route;
      legs.push({
        mode: route.mode,
        fromName: edge.fromName,
        toName: edge.toName,
        fromCoordinates: edge.fromCoordinates,
        toCoordinates: edge.toCoordinates,
        durationMinutes: edge.durationMin,
        distanceKm: Math.round(edge.distanceKm * 10) / 10,
        routeId: route.id,
        routeLabel: `${route.code} · ${route.name}`,
        routeColor: route.color,
        stops: edge.rideStops ?? 0,
        fareBdt: edge.fareBdt,
        headwayMinutes: effectiveHeadway(route),
        instruction: `Wait about ${Math.round(wait)} min, then take ${route.name} from ${edge.fromName} to ${edge.toName} (${edge.rideStops ?? 0} stops).`,
        geometry: edge.geometry,
        emissionsGrams: Math.round(edge.emissionsGrams),
      });
      continue;
    }
    if (edge.durationMin <= 0 && edge.distanceKm <= 0) continue;
    const isAccess = edge.kind === "walk-access";
    const isEgress = edge.kind === "walk-egress";
    const instruction = isAccess
      ? `Walk from ${edge.fromName} to ${edge.toName}.`
      : isEgress
        ? `Walk from ${edge.fromName} to ${destination.name}.`
        : `Transfer on foot from ${edge.fromName} to ${edge.toName}.`;
    legs.push({
      mode: "walk",
      fromName: edge.fromName,
      toName: edge.toName,
      fromCoordinates: edge.fromCoordinates,
      toCoordinates: edge.toCoordinates,
      durationMinutes: edge.durationMin,
      distanceKm: Math.round(edge.distanceKm * 10) / 10,
      fareBdt: 0,
      instruction,
      geometry: [edge.fromCoordinates, edge.toCoordinates],
    });
  }
  return mergeWalkingLegs(legs);
}

function optionFromPath(
  path: Edge[],
  origin: GazetteerPlace,
  destination: GazetteerPlace,
  departureTime: string,
  departureMinutes: number,
  hour: number,
  stepFree: boolean,
  now: Date,
): Candidate | null {
  const rawLegs = pathToLegs(path, origin, destination);
  const rideLegs = rawLegs.filter((leg) => leg.routeId);
  if (rideLegs.length === 0) return null;
  const legs = rawLegs;
  const durationMinutes = Math.max(1, Math.round(legs.reduce((sum, leg) => sum + leg.durationMinutes, 0)));
  const fareBdt = legs.reduce((sum, leg) => sum + (leg.fareBdt ?? 0), 0);
  const walkingKm = Math.round(legs.filter((leg) => leg.mode === "walk").reduce((sum, leg) => sum + leg.distanceKm, 0) * 10) / 10;
  const distanceKm = Math.round(legs.reduce((sum, leg) => sum + leg.distanceKm, 0) * 10) / 10;
  const emissionsGrams = legs.reduce((sum, leg) => sum + (leg.emissionsGrams ?? 0), 0);
  const stops = legs.reduce((sum, leg) => sum + (leg.stops ?? 0), 0);
  const transfers = Math.max(0, rideLegs.length - 1);
  const arrival = formatClockMinutes(departureMinutes + durationMinutes);
  const codes = rideLegs.map((leg) => leg.routeLabel?.split(" ")[0] ?? leg.mode.toUpperCase());
  const label = codes.length === 1 ? `${codes[0]} direct` : codes.join(" → ");

  const warnings: string[] = [];
  if (rideLegs.some((leg) => leg.routeId === "metro-m6")) {
    warnings.push(
      "Demo service notice: Line 6 trains are running every 12 minutes instead of 6 in this scenario.",
    );
  }
  if (rideLegs.some((leg) => leg.mode === "bus") && ((hour >= 7 && hour <= 10) || (hour >= 16 && hour <= 20))) {
    warnings.push("Peak-hour demonstration traffic may make buses less predictable.");
  }
  const touchesFarmgate = legs.some(
    (leg) =>
      leg.routeId !== undefined &&
      (haversineKm(leg.fromCoordinates, FARMGATE) < 0.9 || haversineKm(leg.toCoordinates, FARMGATE) < 0.9),
  );
  if (touchesFarmgate && rideLegs.some((leg) => leg.mode === "bus")) {
    warnings.push("Demo roadworks at Farmgate may delay buses on this route.");
  }
  if (stepFree) {
    warnings.push("Step-free option uses CityPulse demo step-free flags. Verify with the operator before travelling.");
  }

  const summaryParts = rideLegs.map(
    (leg) => `${leg.routeLabel?.split(" ")[0] ?? leg.mode.toUpperCase()} from ${leg.fromName} to ${leg.toName}`,
  );
  const summary = `Take ${summaryParts.join(", then ")}.${walkingKm > 0 ? ` Includes ${walkingKm} km of walking.` : ""}`;

  const option: JourneyOption = {
    id: `transit-${codes.join("-")}-${stepFree ? "sf" : "std"}-${Math.round(fareBdt)}`,
    label,
    summary,
    modes: Array.from(new Set(legs.map((leg) => leg.mode))),
    legs,
    departureTime,
    arrivalTime: arrival.time,
    arrivalDayOffset: arrival.dayOffset,
    durationMinutes,
    fareBdt,
    walkingKm,
    cyclingKm: 0,
    distanceKm,
    transfers,
    stops,
    emissionsGrams,
    isDemo: true,
    warnings,
    assumptions: ROUTING_ASSUMPTIONS,
    sourceMeta: sourceWithRuntime(SOURCES.demoRouting, {
      observedAt: now.toISOString(),
      retrievedAt: now.toISOString(),
    }),
  };
  const signature = `transit-${legs
    .map((leg) => `${leg.mode}:${leg.routeId ?? "walk"}:${leg.fromName}>${leg.toName}`)
    .join("|")}`;
  return { option, signature, stepFree };
}

function optionScore(option: JourneyOption, preference: JourneyPreference): number {
  switch (preference) {
    case "fastest":
      return option.durationMinutes;
    case "cheapest":
      return option.fareBdt + option.durationMinutes * 0.04;
    case "fewest-transfers":
      return option.transfers * 28 + option.durationMinutes;
    case "least-walking":
      return option.walkingKm * 22 + option.durationMinutes * 0.6;
    case "step-free":
      return option.walkingKm * 10 + option.durationMinutes;
    case "lowest-emissions":
      return option.emissionsGrams * 0.1 + option.durationMinutes * 0.4 + option.fareBdt * 0.2;
  }
}

export interface PlanJourneysInput {
  originId: string;
  destinationId: string;
  departureTime: string; // HH:mm
  modes: TravelMode[];
  preference: JourneyPreference;
  now?: Date;
}

export function planJourneys(input: PlanJourneysInput): JourneyOption[] {
  const origin = GAZETTEER_BY_ID[input.originId];
  const destination = GAZETTEER_BY_ID[input.destinationId];
  if (!origin || !destination || origin.id === destination.id) return [];

  const now = input.now ?? new Date();
  const departureMinutes = parseTimeToMinutes(input.departureTime);
  const departureTime = formatClockMinutes(departureMinutes).time;
  const hour = Math.floor(departureMinutes / 60) % 24;
  const enabledModes: TravelMode[] = input.modes.length > 0 ? input.modes : ["walk"];
  const enabledTransit = enabledModes.filter((mode): mode is TransitMode =>
    TRANSIT_TRAVEL_MODES.includes(mode as TransitMode),
  );
  const corridors = getDemoTrafficCorridors(now);
  const congestionIndex = citywideHourlyProfile(corridors)[hour] ?? 0;
  const routes = getDemoTransitRoutes(now);

  const candidates: Candidate[] = [];

  for (const directMode of ["walk", "cycle", "car"] as const) {
    if (!enabledModes.includes(directMode)) continue;
    candidates.push(
      buildDirectOption(
        directMode,
        origin,
        destination,
        departureTime,
        departureMinutes,
        hour,
        congestionIndex,
        now,
      ),
    );
  }

  if (enabledTransit.length > 0) {
    const graph = buildGraph(origin, destination, enabledModes, routes);
    const variants: Array<{ preference: JourneyPreference; stepFree: boolean }> = [
      { preference: input.preference, stepFree: input.preference === "step-free" },
      { preference: "fastest", stepFree: false },
      { preference: "cheapest", stepFree: false },
      { preference: "fewest-transfers", stepFree: false },
      { preference: "least-walking", stepFree: false },
      { preference: "lowest-emissions", stepFree: false },
      { preference: "step-free", stepFree: true },
    ];
    const seenVariants = new Set<string>();
    for (const variant of variants) {
      const key = `${variant.preference}-${variant.stepFree}`;
      if (seenVariants.has(key)) continue;
      seenVariants.add(key);
      const path = runDijkstra(graph, variant.preference, variant.stepFree);
      if (!path) continue;
      const candidate = optionFromPath(
        path,
        origin,
        destination,
        departureTime,
        departureMinutes,
        hour,
        variant.stepFree,
        now,
      );
      if (candidate) candidates.push(candidate);
    }
  }

  const unique = new Map<string, Candidate>();
  for (const candidate of candidates) {
    if (!unique.has(candidate.signature)) unique.set(candidate.signature, candidate);
  }

  return Array.from(unique.values())
    .sort((a, b) => {
      const penaltyA = input.preference === "step-free" && !a.stepFree ? 24 : 0;
      const penaltyB = input.preference === "step-free" && !b.stepFree ? 24 : 0;
      return (
        optionScore(a.option, input.preference) + penaltyA -
        (optionScore(b.option, input.preference) + penaltyB)
      );
    })
    .slice(0, 4)
    .map((candidate) => candidate.option);
}

export function optionUsesModes(option: JourneyOption, modes: TravelMode[]): boolean {
  return option.modes.every((mode) => modes.includes(mode));
}
