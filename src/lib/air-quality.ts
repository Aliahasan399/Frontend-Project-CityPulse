import type { PollutantReadings } from "@/types/domain";

export type AqiCategoryKey =
  | "good"
  | "moderate"
  | "usg"
  | "unhealthy"
  | "very-unhealthy"
  | "hazardous";

export interface AqiCategory {
  key: AqiCategoryKey;
  label: string;
  labelBn: string;
  range: string;
  guidance: string;
  guidanceBn: string;
  tone: "good" | "moderate" | "sensitive" | "unhealthy" | "very-unhealthy" | "hazardous";
}

const CATEGORIES: Array<AqiCategory & { min: number; max: number }> = [
  {
    key: "good",
    label: "Good",
    labelBn: "ভালো",
    range: "0–50",
    min: 0,
    max: 50,
    tone: "good",
    guidance: "Air quality is satisfactory for most people. Outdoor activity can continue as usual.",
    guidanceBn: "বাতাসের গুণমান বেশিরভাগ মানুষের জন্য সন্তোষজনক। স্বাভাবিকভাবেই বাইরের কাজ চালিয়ে যাওয়া যায়।",
  },
  {
    key: "moderate",
    label: "Moderate",
    labelBn: "মাঝারি",
    range: "51–100",
    min: 51,
    max: 100,
    tone: "moderate",
    guidance:
      "Acceptable for most people. Anyone unusually sensitive to air pollution may prefer lighter or shorter outdoor exertion.",
    guidanceBn:
      "বেশিরভাগ মানুষের জন্য গ্রহণযোগ্য। বায়ুদূষণে অস্বাভাবিক সংবেদনশীল হলে হাঁটা বা ব্যায়াম কিছুটা হালকা বা ছোট রাখা ভালো।",
  },
  {
    key: "usg",
    label: "Unhealthy for sensitive groups",
    labelBn: "সংবেদনশীল গোষ্ঠীর জন্য অস্বাস্থ্যকর",
    range: "101–150",
    min: 101,
    max: 150,
    tone: "sensitive",
    guidance:
      "People who are unusually sensitive may want to reduce long or intense outdoor activity and take breaks.",
    guidanceBn:
      "অস্বাভাবিক সংবেদনশীল মানুষ দীর্ঘ বা তীব্র বাইরের কাজ কমানো এবং মাঝে বিশ্রাম নেওয়ার কথা ভাবতে পারেন।",
  },
  {
    key: "unhealthy",
    label: "Unhealthy",
    labelBn: "অস্বাস্থ্যকর",
    range: "151–200",
    min: 151,
    max: 200,
    tone: "unhealthy",
    guidance:
      "More people may notice effects. Consider shortening or reducing outdoor exertion and using a quieter route.",
    guidanceBn:
      "অনেকেই প্রভাব টের পেতে পারেন। বাইরের পরিশ্রম কমানো বা ছোট করা এবং কম যানবাহনের রুট বেছে নেওয়ার কথা ভাবুন।",
  },
  {
    key: "very-unhealthy",
    label: "Very unhealthy",
    labelBn: "খুব অস্বাস্থ্যকর",
    range: "201–300",
    min: 201,
    max: 300,
    tone: "very-unhealthy",
    guidance:
      "Avoid prolonged outdoor exertion where you can. Keep windows closed if outdoor air is worse than indoor air.",
    guidanceBn:
      "সম্ভব হলে দীর্ঘ সময় বাইরে পরিশ্রম এড়িয়ে চলুন। বাইরের বাতাস ঘরের চেয়ে খারাপ হলে জানালা বন্ধ রাখুন।",
  },
  {
    key: "hazardous",
    label: "Hazardous",
    labelBn: "বিপজ্জনক",
    range: "301+",
    min: 301,
    max: Number.POSITIVE_INFINITY,
    tone: "hazardous",
    guidance:
      "Stay indoors where possible and reduce outdoor exertion. Follow any instructions issued by local authorities.",
    guidanceBn:
      "সম্ভব হলে ঘরে থাকুন এবং বাইরের পরিশ্রম কমান। স্থানীয় কর্তৃপক্ষের নির্দেশনা মানুন।",
  },
];

export function getAqiCategory(aqi: number | null | undefined): AqiCategory {
  const value = typeof aqi === "number" && Number.isFinite(aqi) ? Math.max(0, aqi) : 0;
  const found =
    CATEGORIES.find((item) => value >= item.min && value <= item.max) ?? CATEGORIES[0];
  const { min: _min, max: _max, ...category } = found;
  void _min;
  void _max;
  return category;
}

export function aqiToneClasses(tone: AqiCategory["tone"]): {
  text: string;
  chip: string;
  bar: string;
  stroke: string;
} {
  switch (tone) {
    case "good":
      return { text: "text-good", chip: "border-good/30 bg-good-soft text-good", bar: "bg-good", stroke: "var(--good)" };
    case "moderate":
      return { text: "text-warn", chip: "border-warn/30 bg-warn-soft text-warn", bar: "bg-warn", stroke: "var(--warn)" };
    case "sensitive":
      return { text: "text-warn", chip: "border-warn/35 bg-warn-soft text-warn", bar: "bg-warn/80", stroke: "var(--warn)" };
    case "unhealthy":
      return { text: "text-danger", chip: "border-danger/30 bg-danger-soft text-danger", bar: "bg-danger", stroke: "var(--danger)" };
    case "very-unhealthy":
      return { text: "text-danger", chip: "border-danger/45 bg-danger/20 text-danger", bar: "bg-danger/80", stroke: "var(--danger)" };
    case "hazardous":
      return { text: "text-danger", chip: "border-danger/60 bg-danger text-white", bar: "bg-danger", stroke: "var(--danger)" };
  }
}

export interface PollutantInfo {
  key: keyof Omit<PollutantReadings, "usAqi">;
  label: string;
  labelBn: string;
  unit: string;
  description: string;
}

export const POLLUTANTS: PollutantInfo[] = [
  { key: "pm25", label: "PM2.5", labelBn: "পিএম২.৫", unit: "µg/m³", description: "Fine particles small enough to travel deep into the lungs." },
  { key: "pm10", label: "PM10", labelBn: "পিএম১০", unit: "µg/m³", description: "Coarser inhalable particles from dust, smoke, and traffic." },
  { key: "no2", label: "NO₂", labelBn: "নাইট্রোজেন ডাইঅক্সাইড", unit: "µg/m³", description: "A traffic-related gas formed in combustion." },
  { key: "so2", label: "SO₂", labelBn: "সালফার ডাইঅক্সাইড", unit: "µg/m³", description: "A gas linked to fuel burning and industry." },
  { key: "co", label: "CO", labelBn: "কার্বন মনোক্সাইড", unit: "µg/m³", description: "An odourless gas from incomplete combustion." },
  { key: "o3", label: "O₃", labelBn: "ওজোন", unit: "µg/m³", description: "Ground-level ozone formed in sunlight." },
];

/** Clamp for a semi-circular gauge scaled to the 0–300 AQI range. */
export function aqiGaugeFraction(aqi: number): number {
  return Math.min(1, Math.max(0, aqi / 300));
}

export function availablePollutants(readings: PollutantReadings): PollutantInfo[] {
  return POLLUTANTS.filter((item) => readings[item.key] !== null && readings[item.key] !== undefined);
}

export function maxPollutantValue(readings: PollutantReadings): number {
  const values = POLLUTANTS.map((item) => readings[item.key] ?? 0);
  return Math.max(1, ...values);
}
