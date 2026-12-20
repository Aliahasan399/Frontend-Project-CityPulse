import type { TrafficCorridor } from "@/types/domain";
import { SOURCES, sourceWithRuntime } from "@/data/sources";

// Shape of a typical weekday congestion curve (0–1 multiplier, 24 hours).
// Morning and evening peaks are intentional; values are illustrative, not measured.
const WEEKDAY_SHAPE = [
  0.16, 0.12, 0.1, 0.1, 0.14, 0.24, 0.42, 0.66, 0.9, 1.0, 0.9, 0.78, 0.68, 0.62, 0.64, 0.72,
  0.86, 0.98, 1.0, 0.88, 0.68, 0.5, 0.34, 0.22,
];

interface CorridorSeed {
  id: string;
  name: string;
  nameBn: string;
  from: string;
  to: string;
  coordinates: [number, number][];
  lengthKm: number;
  freeFlowSpeedKph: number;
  peakIndex: number;
  phaseShift: number;
}

const SEEDS: CorridorSeed[] = [
  {
    id: "mirpur-road",
    name: "Mirpur Road",
    nameBn: "মিরপুর রোড",
    from: "Gabtoli",
    to: "Shahbagh",
    coordinates: [
      [90.3405, 23.7807],
      [90.3505, 23.7792],
      [90.365, 23.775],
      [90.3728, 23.7688],
      [90.3807, 23.7625],
      [90.3816, 23.7591],
      [90.3808, 23.7557],
      [90.382, 23.7468],
      [90.3838, 23.7395],
      [90.39, 23.7378],
      [90.3956, 23.7389],
    ],
    lengthKm: 12.8,
    freeFlowSpeedKph: 40,
    peakIndex: 82,
    phaseShift: 0,
  },
  {
    id: "kazi-nazrul-avenue",
    name: "Kazi Nazrul Islam Ave & Airport Road",
    nameBn: "কাজী নজরুল ইসলাম এভিনিউ ও এয়ারপোর্ট রোড",
    from: "Shahbagh",
    to: "Uttara North",
    coordinates: [
      [90.3956, 23.7389],
      [90.3928, 23.7482],
      [90.3895, 23.7562],
      [90.3875, 23.7655],
      [90.3935, 23.7718],
      [90.3995, 23.7776],
      [90.4022, 23.7861],
      [90.4043, 23.7936],
      [90.405, 23.806],
      [90.4065, 23.822],
      [90.4048, 23.838],
      [90.4056, 23.8514],
      [90.4088, 23.8635],
      [90.3973, 23.8759],
    ],
    lengthKm: 15.4,
    freeFlowSpeedKph: 42,
    peakIndex: 80,
    phaseShift: 0,
  },
  {
    id: "gulshan-avenue",
    name: "Gulshan Avenue",
    nameBn: "গুলশান এভিনিউ",
    from: "Mohakhali",
    to: "Gulshan 2 Circle",
    coordinates: [
      [90.3995, 23.7776],
      [90.4045, 23.7794],
      [90.4098, 23.7818],
      [90.4142, 23.7862],
      [90.416, 23.7925],
    ],
    lengthKm: 4.3,
    freeFlowSpeedKph: 30,
    peakIndex: 66,
    phaseShift: 1,
  },
  {
    id: "purbachal-expressway",
    name: "Purbachal Expressway",
    nameBn: "পূর্বাচল এক্সপ্রেসওয়ে",
    from: "Kuril Flyover",
    to: "Purbachal",
    coordinates: [
      [90.4225, 23.8223],
      [90.4335, 23.825],
      [90.445, 23.827],
      [90.457, 23.831],
      [90.469, 23.834],
      [90.482, 23.837],
    ],
    lengthKm: 12.2,
    freeFlowSpeedKph: 60,
    peakIndex: 36,
    phaseShift: -1,
  },
  {
    id: "mayor-hanif-flyover",
    name: "Mayor Mohammad Hanif Flyover",
    nameBn: "মেয়র মোহাম্মদ হানিফ ফ্লাইওভার",
    from: "Gulistan",
    to: "Jatrabari",
    coordinates: [
      [90.4115, 23.7275],
      [90.4148, 23.725],
      [90.419, 23.7228],
      [90.424, 23.7185],
      [90.429, 23.714],
      [90.4343, 23.7092],
    ],
    lengthKm: 5.6,
    freeFlowSpeedKph: 45,
    peakIndex: 70,
    phaseShift: 0,
  },
  {
    id: "dhanmondi-asad-gate",
    name: "Dhanmondi 27 – Asad Gate Link",
    nameBn: "ধানমন্ডি ২৭ – আসাদ গেট সংযোগ সড়ক",
    from: "Dhanmondi 27",
    to: "Asad Gate",
    coordinates: [
      [90.3808, 23.7557],
      [90.3802, 23.7578],
      [90.3797, 23.76],
      [90.3807, 23.7625],
    ],
    lengthKm: 2.3,
    freeFlowSpeedKph: 25,
    peakIndex: 74,
    phaseShift: 1,
  },
];

function buildHourlyIndex(peakIndex: number, phaseShift: number): number[] {
  return Array.from({ length: 24 }, (_, hour) => {
    const sourceHour = ((hour - phaseShift) % 24 + 24) % 24;
    const shape = WEEKDAY_SHAPE[sourceHour] ?? 0.2;
    return Math.round(Math.min(98, Math.max(6, peakIndex * shape + (hour % 3) * 0.8)));
  });
}

export function getDemoTrafficCorridors(now: Date = new Date()): TrafficCorridor[] {
  const retrievedAt = now.toISOString();
  const meta = sourceWithRuntime(SOURCES.demoTraffic, {
    observedAt: retrievedAt,
    retrievedAt,
  });
  return SEEDS.map((seed) => {
    const freeFlowMinutes = (seed.lengthKm / seed.freeFlowSpeedKph) * 60;
    return {
      id: seed.id,
      name: seed.name,
      nameBn: seed.nameBn,
      from: seed.from,
      to: seed.to,
      coordinates: seed.coordinates,
      lengthKm: seed.lengthKm,
      freeFlowSpeedKph: seed.freeFlowSpeedKph,
      freeFlowMinutes: Math.round(freeFlowMinutes * 10) / 10,
      baseSpeedKph: seed.freeFlowSpeedKph,
      hourlyIndex: buildHourlyIndex(seed.peakIndex, seed.phaseShift),
      isDemo: true,
      meta,
    };
  });
}

export function currentDhakaHour(now: Date = new Date()): number {
  const hourStr = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    hour12: false,
  }).format(now);
  const parsed = Number.parseInt(hourStr, 10);
  return Number.isFinite(parsed) ? parsed % 24 : 12;
}
