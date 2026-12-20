import type { CityAlert, DataMode } from "@/types/domain";
import { SOURCES, sourceWithRuntime } from "@/data/sources";

interface DemoAlertSeed {
  id: string;
  title: string;
  summary: string;
  description: string;
  category: CityAlert["category"];
  severity: CityAlert["severity"];
  area: string;
  coordinates: [number, number] | null;
  affectedRadiusM: number | null;
  minutesAgo: number;
  updatedMinutesAgo: number;
}

const SEEDS: DemoAlertSeed[] = [
  {
    id: "alert-shahbagh-signal",
    title: "Traffic signals out at Shahbagh intersection",
    summary: "Manual traffic control is directing vehicles through the junction. Expect queues on Kazi Nazrul Islam Avenue and Shahbagh Road.",
    description:
      "Demonstration notice: the signal controller at Shahbagh is reported offline. Traffic is moving slowly in all approaches. Use Farmgate or Katabon if your trip does not need Shahbagh.",
    category: "obstruction",
    severity: "high",
    area: "Shahbagh",
    coordinates: [90.3956, 23.7389],
    affectedRadiusM: 600,
    minutesAgo: 24,
    updatedMinutesAgo: 9,
  },
  {
    id: "alert-mirpur-road-queue",
    title: "Heavy queue on Mirpur Road near Asad Gate",
    summary: "Northbound traffic is backed up towards Shyamoli. Allow around 15–20 extra minutes.",
    description:
      "Demonstration notice: slow-moving traffic is reported between Shyamoli and Asad Gate. Bus passengers should expect uneven gaps between services.",
    category: "obstruction",
    severity: "moderate",
    area: "Asad Gate",
    coordinates: [90.3807, 23.7625],
    affectedRadiusM: 900,
    minutesAgo: 42,
    updatedMinutesAgo: 18,
  },
  {
    id: "alert-metro-headway",
    title: "Metro Line 6 intervals extended to 12 minutes",
    summary: "Demonstration service notice: southbound trains are running at longer intervals between Uttara North and Motijheel.",
    description:
      "Demonstration notice: allow extra waiting time at intermediate stations. This is simulated service information, not a DMTCL announcement.",
    category: "transport",
    severity: "moderate",
    area: "Uttara North – Motijheel",
    coordinates: [90.3973, 23.8759],
    affectedRadiusM: null,
    minutesAgo: 58,
    updatedMinutesAgo: 21,
  },
  {
    id: "alert-farmgate-roadworks",
    title: "Roadworks narrow Kazi Nazrul Islam Avenue at Farmgate",
    summary: "One northbound lane is closed beside the Farmgate overpass. Expect slow traffic through the middle of the day.",
    description:
      "Demonstration notice: utility work occupies part of the northbound carriageway near Farmgate. Pedestrian access to the metro station remains open in this scenario.",
    category: "construction",
    severity: "moderate",
    area: "Farmgate",
    coordinates: [90.3895, 23.7562],
    affectedRadiusM: 450,
    minutesAgo: 190,
    updatedMinutesAgo: 65,
  },
  {
    id: "alert-paltan-closure",
    title: "Road closed near Paltan for a public event",
    summary: "Private vehicles are being diverted from the Paltan–Motijheel stretch until late evening.",
    description:
      "Demonstration notice: expect diversions around Paltan and Gulistan. Use the metro or a route that avoids Motijheel for evening travel in this scenario.",
    category: "closure",
    severity: "high",
    area: "Paltan",
    coordinates: [90.4137, 23.7331],
    affectedRadiusM: 700,
    minutesAgo: 135,
    updatedMinutesAgo: 35,
  },
  {
    id: "alert-north-air-quality",
    title: "Air quality unhealthy in north Dhaka",
    summary: "Demonstration station readings are in the Unhealthy band. Sensitive groups may want to shorten outdoor exertion.",
    description:
      "Demonstration notice: the simulated Mirpur and Uttara stations are reporting elevated PM2.5. This is not an official Department of Environment bulletin.",
    category: "environment",
    severity: "high",
    area: "Mirpur & Uttara",
    coordinates: [90.378, 23.822],
    affectedRadiusM: 3500,
    minutesAgo: 55,
    updatedMinutesAgo: 15,
  },
  {
    id: "alert-evening-rain",
    title: "Light rain possible during the evening commute",
    summary: "The demonstration forecast shows a short window of drizzle between 17:30 and 19:30.",
    description:
      "Demonstration weather note: roads may be slippery at the start of the commute. Carry a light rain cover if you are travelling after sunset.",
    category: "weather",
    severity: "low",
    area: "Dhaka wide",
    coordinates: null,
    affectedRadiusM: null,
    minutesAgo: 80,
    updatedMinutesAgo: 30,
  },
  {
    id: "alert-rampura-diversion",
    title: "Bus 6 diverted via Bangla Motor",
    summary: "Southbound buses are skipping the Karwan Bazar stop because of congestion near Farmgate.",
    description:
      "Demonstration notice: use the Karwan Bazar metro station or walk from Bangla Motor if you normally board Bus 6 there.",
    category: "transport",
    severity: "low",
    area: "Bangla Motor – Karwan Bazar",
    coordinates: [90.3937, 23.746], 
    affectedRadiusM: 500,
    minutesAgo: 33,
    updatedMinutesAgo: 12,
  },
  {
    id: "alert-dhanmondi-signal-work",
    title: "Signal maintenance at Dhanmondi 27",
    summary: "Technicians are working on the junction controller until 16:00. Police are managing the crossing.",
    description:
      "Demonstration public-service notice: brief holds are expected on Mirpur Road at Dhanmondi 27 while maintenance is under way.",
    category: "public-service",
    severity: "low",
    area: "Dhanmondi 27",
    coordinates: [90.3808, 23.7557],
    affectedRadiusM: 350,
    minutesAgo: 150,
    updatedMinutesAgo: 50,
  },
  {
    id: "alert-airport-road-accident",
    title: "Two-vehicle collision on Airport Road near Banani",
    summary: "One southbound lane is partly blocked. Traffic is passing slowly past the Airport Road overbridge.",
    description:
      "Demonstration notice: emergency crews are at the scene in this scenario. Allow extra time for trips to and from Hazrat Shahjalal International Airport.",
    category: "accident",
    severity: "high",
    area: "Banani",
    coordinates: [90.402, 23.793],
    affectedRadiusM: 500,
    minutesAgo: 16,
    updatedMinutesAgo: 6,
  },
];

export function getDemoAlerts(now: Date = new Date()): CityAlert[] {
  const nowMs = now.getTime();
  const retrievedAt = now.toISOString();
  return SEEDS.map((seed) => {
    const startedAt = new Date(nowMs - seed.minutesAgo * 60_000).toISOString();
    const updatedAt = new Date(nowMs - seed.updatedMinutesAgo * 60_000).toISOString();
    return {
      id: seed.id,
      title: seed.title,
      summary: seed.summary,
      description: seed.description,
      category: seed.category,
      severity: seed.severity,
      area: seed.area,
      coordinates: seed.coordinates,
      affectedRadiusM: seed.affectedRadiusM,
      startedAt,
      updatedAt,
      sourceLabel: "CityPulse demonstration dataset",
      sourceUrl: null,
      isDemo: true,
      meta: sourceWithRuntime(SOURCES.demoAlerts, {
        observedAt: updatedAt,
        retrievedAt,
        updatedAt,
      }),
    };
  });
}

export function getActiveAlerts(mode: DataMode, now: Date = new Date()): CityAlert[] {
  return mode === "demo" ? getDemoAlerts(now) : [];
}

export const ALERT_CATEGORIES: CityAlert["category"][] = [
  "accident",
  "obstruction",
  "construction",
  "closure",
  "transport",
  "weather",
  "environment",
  "public-service",
];
