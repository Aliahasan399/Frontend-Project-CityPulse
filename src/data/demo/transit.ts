import type { TransitMode, TransitRoute, TransitStop } from "@/types/domain";
import { SOURCES, sourceWithRuntime } from "@/data/sources";

export const TRANSIT_MODE_LABELS: Record<TransitMode, { en: string; bn: string }> = {
  metro: { en: "Metro", bn: "মেট্রো" },
  bus: { en: "Bus", bn: "বাস" },
  train: { en: "Train", bn: "ট্রেন" },
};

export const DEMO_STOPS: TransitStop[] = [
  // MRT Line 6 reference sequence (coordinates approximate).
  { id: "uttara-north", name: "Uttara North", nameBn: "উত্তরা উত্তর", area: "Uttara", coordinates: [90.3973, 23.8759], modes: ["metro"], stepFree: true },
  { id: "uttara-center", name: "Uttara Center", nameBn: "উত্তরা সেন্টার", area: "Uttara", coordinates: [90.3958, 23.8687], modes: ["metro"] },
  { id: "uttara-south", name: "Uttara South", nameBn: "উত্তরা দক্ষিণ", area: "Uttara", coordinates: [90.3936, 23.8627], modes: ["metro"] },
  { id: "pallabi", name: "Pallabi", nameBn: "পল্লবী", area: "Mirpur", coordinates: [90.3896, 23.8501], modes: ["metro"] },
  { id: "mirpur-11", name: "Mirpur 11", nameBn: "মিরপুর ১১", area: "Mirpur", coordinates: [90.378, 23.8265], modes: ["metro"] },
  { id: "mirpur-10", name: "Mirpur 10", nameBn: "মিরপুর ১০", area: "Mirpur", coordinates: [90.3745, 23.8223], modes: ["metro"], isInterchange: true, stepFree: true },
  { id: "kazipara", name: "Kazipara", nameBn: "কাজীপাড়া", area: "Mirpur", coordinates: [90.3716, 23.8132], modes: ["metro"] },
  { id: "shewrapara", name: "Shewrapara", nameBn: "শেওড়াপাড়া", area: "Mirpur", coordinates: [90.3708, 23.8048], modes: ["metro"] },
  { id: "agargaon", name: "Agargaon", nameBn: "আগারগাঁও", area: "Agargaon", coordinates: [90.3795, 23.778], modes: ["metro"], isInterchange: true, stepFree: true },
  { id: "bijoy-sarani", name: "Bijoy Sarani", nameBn: "বিজয় সরণি", area: "Farmgate", coordinates: [90.3861, 23.765], modes: ["metro"] },
  { id: "farmgate", name: "Farmgate", nameBn: "ফার্মগেট", area: "Farmgate", coordinates: [90.3895, 23.7562], modes: ["metro", "bus"], isInterchange: true, stepFree: true },
  { id: "karwan-bazar", name: "Karwan Bazar", nameBn: "কাওরান বাজার", area: "Karwan Bazar", coordinates: [90.3928, 23.7515], modes: ["metro"] },
  { id: "shahbagh", name: "Shahbagh", nameBn: "শাহবাগ", area: "Shahbagh", coordinates: [90.3956, 23.7389], modes: ["metro", "bus"], isInterchange: true, stepFree: true },
  { id: "dhaka-university", name: "Dhaka University", nameBn: "ঢাকা বিশ্ববিদ্যালয়", area: "Shahbagh", coordinates: [90.3951, 23.7323], modes: ["metro"] },
  { id: "secretariat", name: "Bangladesh Secretariat", nameBn: "বাংলাদেশ সচিবালয়", area: "Secretariat", coordinates: [90.409, 23.7285], modes: ["metro"] },
  { id: "motijheel", name: "Motijheel", nameBn: "মতিঝিল", area: "Motijheel", coordinates: [90.4172, 23.7331], modes: ["metro", "bus"], isInterchange: true, stepFree: true },

  // Bus and rail stops.
  { id: "paltan", name: "Paltan", nameBn: "পল্টন", area: "Paltan", coordinates: [90.4137, 23.7331], modes: ["bus"] },
  { id: "gulistan", name: "Gulistan", nameBn: "গুলিস্তান", area: "Gulistan", coordinates: [90.4115, 23.7275], modes: ["bus"] },
  { id: "jatrabari", name: "Jatrabari", nameBn: "যাত্রাবাড়ী", area: "Jatrabari", coordinates: [90.4343, 23.7092], modes: ["bus"], stepFree: true },
  { id: "mohakhali", name: "Mohakhali", nameBn: "মহাখালী", area: "Mohakhali", coordinates: [90.3995, 23.7776], modes: ["bus"], isInterchange: true, stepFree: true },
  { id: "banani", name: "Banani", nameBn: "বনানী", area: "Banani", coordinates: [90.4043, 23.7936], modes: ["bus"] },
  { id: "airport", name: "Airport", nameBn: "বিমানবন্দর", area: "Airport", coordinates: [90.4056, 23.8514], modes: ["bus"], stepFree: true },
  { id: "jasimuddin", name: "Jasimuddin", nameBn: "জসিমউদ্দীন", area: "Uttara", coordinates: [90.4025, 23.8366], modes: ["bus"] },
  { id: "science-lab", name: "Science Lab", nameBn: "সায়েন্স ল্যাব", area: "Dhanmondi", coordinates: [90.3838, 23.7395], modes: ["bus"], isInterchange: true },
  { id: "dhanmondi-27", name: "Dhanmondi 27", nameBn: "ধানমন্ডি ২৭", area: "Dhanmondi", coordinates: [90.3808, 23.7557], modes: ["bus"] },
  { id: "asad-gate", name: "Asad Gate", nameBn: "আসাদ গেট", area: "Mohammadpur", coordinates: [90.3807, 23.7625], modes: ["bus"] },
  { id: "shyamoli", name: "Shyamoli", nameBn: "শ্যামলী", area: "Shyamoli", coordinates: [90.365, 23.775], modes: ["bus"] },
  { id: "gabtoli", name: "Gabtoli", nameBn: "গাবতলী", area: "Gabtoli", coordinates: [90.3405, 23.7807], modes: ["bus"], stepFree: true },
  { id: "kallyanpur", name: "Kallyanpur", nameBn: "কল্যাণপুর", area: "Mirpur", coordinates: [90.357, 23.78], modes: ["bus"] },
  { id: "kamalapur", name: "Kamalapur", nameBn: "কমলাপুর", area: "Kamalapur", coordinates: [90.4255, 23.7322], modes: ["bus", "train"], isInterchange: true, stepFree: true },
  { id: "gendaria", name: "Gendaria", nameBn: "গেন্ডারিয়া", area: "Gendaria", coordinates: [90.424, 23.716], modes: ["train"] },
  { id: "fatullah", name: "Fatullah", nameBn: "ফতুল্লা", area: "Narayanganj", coordinates: [90.453, 23.646], modes: ["train"] },
  { id: "narayanganj", name: "Narayanganj", nameBn: "নারায়ণগঞ্জ", area: "Narayanganj", coordinates: [90.499, 23.623], modes: ["train"], stepFree: true },
];

export const DEMO_STOPS_BY_ID: Record<string, TransitStop> = Object.fromEntries(
  DEMO_STOPS.map((stop) => [stop.id, stop]),
);

interface RouteSeed {
  id: string;
  code: string;
  name: string;
  nameBn: string;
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
}

const ROUTE_SEEDS: RouteSeed[] = [
  {
    id: "metro-m6",
    code: "M6",
    name: "MRT Line 6",
    nameBn: "এমআরটি লাইন ৬",
    operator: "DMTCL (reference sequence — demo timetable)",
    mode: "metro",
    color: "#2BB3A3",
    summary:
      "North–south metro spine from Uttara North to Motijheel. The station sequence follows the publicly known Line 6 alignment; intervals, fares, and operating hours here are simulated.",
    stopIds: [
      "uttara-north",
      "uttara-center",
      "uttara-south",
      "pallabi",
      "mirpur-11",
      "mirpur-10",
      "kazipara",
      "shewrapara",
      "agargaon",
      "bijoy-sarani",
      "farmgate",
      "karwan-bazar",
      "shahbagh",
      "dhaka-university",
      "secretariat",
      "motijheel",
    ],
    headwayMinutes: 6,
    firstService: "07:00",
    lastService: "21:20",
    fareMin: 20,
    fareMax: 100,
  },
  {
    id: "bus-6",
    code: "B6",
    name: "Bus 6 — Motijheel ↔ Uttara",
    nameBn: "বাস ৬ — মতিঝিল ↔ উত্তরা",
    operator: "Demo city bus",
    mode: "bus",
    color: "#F5B544",
    summary: "Demonstration bus route along Shahbagh, Farmgate, Mohakhali, and Airport Road to Uttara.",
    stopIds: ["motijheel", "paltan", "shahbagh", "farmgate", "mohakhali", "banani", "airport", "jasimuddin", "uttara-north"],
    headwayMinutes: 14,
    firstService: "06:00",
    lastService: "22:30",
    fareMin: 20,
    fareMax: 60,
  },
  {
    id: "bus-2",
    code: "B2",
    name: "Bus 2 — Motijheel ↔ Gabtoli",
    nameBn: "বাস ২ — মতিঝিল ↔ গাবতলী",
    operator: "Demo city bus",
    mode: "bus",
    color: "#E78A4E",
    summary: "Demonstration bus route via Paltan, Shahbagh, Science Lab, Dhanmondi 27, and Shyamoli.",
    stopIds: ["motijheel", "paltan", "shahbagh", "science-lab", "dhanmondi-27", "asad-gate", "shyamoli", "gabtoli"],
    headwayMinutes: 12,
    firstService: "06:00",
    lastService: "22:00",
    fareMin: 20,
    fareMax: 55,
  },
  {
    id: "bus-8",
    code: "B8",
    name: "Bus 8 — Motijheel ↔ Jatrabari",
    nameBn: "বাস ৮ — মতিঝিল ↔ যাত্রাবাড়ী",
    operator: "Demo city bus",
    mode: "bus",
    color: "#77B9FF",
    summary: "Demonstration bus link from Motijheel through Paltan and Gulistan to Jatrabari.",
    stopIds: ["motijheel", "paltan", "gulistan", "jatrabari"],
    headwayMinutes: 10,
    firstService: "06:30",
    lastService: "22:00",
    fareMin: 15,
    fareMax: 35,
  },
  {
    id: "bus-41",
    code: "B41",
    name: "Bus 41 — Motijheel ↔ Mirpur 10",
    nameBn: "বাস ৪১ — মতিঝিল ↔ মিরপুর ১০",
    operator: "Demo city bus",
    mode: "bus",
    color: "#C792EA",
    summary: "Demonstration cross-town bus via Shahbagh, Farmgate, Asad Gate, Shyamoli, and Kallyanpur.",
    stopIds: ["motijheel", "paltan", "shahbagh", "farmgate", "asad-gate", "shyamoli", "kallyanpur", "mirpur-10"],
    headwayMinutes: 16,
    firstService: "06:30",
    lastService: "21:30",
    fareMin: 20,
    fareMax: 60,
  },
  {
    id: "train-r1",
    code: "R1",
    name: "Commuter Rail — Kamalapur ↔ Narayanganj",
    nameBn: "কমিউটার ট্রেন — কমলাপুর ↔ নারায়ণগঞ্জ",
    operator: "Bangladesh Railway (reference — demo timetable)",
    mode: "train",
    color: "#EF6F6C",
    summary: "Demonstration commuter rail service from Kamalapur to Narayanganj via Gendaria and Fatullah.",
    stopIds: ["kamalapur", "gendaria", "fatullah", "narayanganj"],
    headwayMinutes: 25,
    firstService: "06:45",
    lastService: "21:45",
    fareMin: 25,
    fareMax: 45,
  },
];

export function getDemoTransitStops(): TransitStop[] {
  return DEMO_STOPS;
}

export function getDemoTransitRoutes(now: Date = new Date()): TransitRoute[] {
  const retrievedAt = now.toISOString();
  const meta = sourceWithRuntime(SOURCES.demoTransit, {
    observedAt: retrievedAt,
    retrievedAt,
  });
  return ROUTE_SEEDS.map((seed) => ({
    id: seed.id,
    code: seed.code,
    name: seed.name,
    nameBn: seed.nameBn,
    operator: seed.operator,
    mode: seed.mode,
    color: seed.color,
    summary: seed.summary,
    stopIds: seed.stopIds,
    headwayMinutes: seed.headwayMinutes,
    firstService: seed.firstService,
    lastService: seed.lastService,
    fareMin: seed.fareMin,
    fareMax: seed.fareMax,
    isDemo: true,
    meta,
  }));
}

export function getDemoTransitRoute(id: string, now: Date = new Date()): TransitRoute | undefined {
  return getDemoTransitRoutes(now).find((route) => route.id === id);
}

export function getStopsForRoute(route: TransitRoute): TransitStop[] {
  return route.stopIds
    .map((id) => DEMO_STOPS_BY_ID[id])
    .filter((stop): stop is TransitStop => Boolean(stop));
}

export function findTransitStopByCoordinates(
  coordinates: [number, number],
  tolerance = 0.004,
): TransitStop | undefined {
  return DEMO_STOPS.find(
    (stop) =>
      Math.abs(stop.coordinates[0] - coordinates[0]) <= tolerance &&
      Math.abs(stop.coordinates[1] - coordinates[1]) <= tolerance,
  );
}
