import type {
  WeatherCondition,
  WeatherDailyPoint,
  WeatherHourlyPoint,
  WeatherSnapshot,
} from "@/types/domain";

export interface WeatherConditionInfo {
  condition: WeatherCondition;
  label: string;
  labelBn: string;
  icon: "sun" | "cloud-sun" | "cloud" | "fog" | "drizzle" | "rain" | "heavy-rain" | "storm" | "snow";
}

const CONDITION_INFO: Record<WeatherCondition, WeatherConditionInfo> = {
  clear: { condition: "clear", label: "Clear sky", labelBn: "পরিষ্কার আকাশ", icon: "sun" },
  "partly-cloudy": { condition: "partly-cloudy", label: "Partly cloudy", labelBn: "আংশিক মেঘলা", icon: "cloud-sun" },
  cloudy: { condition: "cloudy", label: "Cloudy", labelBn: "মেঘলা", icon: "cloud" },
  fog: { condition: "fog", label: "Fog or haze", labelBn: "কুয়াশা বা ধোঁয়াশা", icon: "fog" },
  drizzle: { condition: "drizzle", label: "Light drizzle", labelBn: "হালকা গুঁড়ি গুঁড়ি বৃষ্টি", icon: "drizzle" },
  rain: { condition: "rain", label: "Rain", labelBn: "বৃষ্টি", icon: "rain" },
  "heavy-rain": { condition: "heavy-rain", label: "Heavy rain", labelBn: "ভারী বৃষ্টি", icon: "heavy-rain" },
  thunderstorm: { condition: "thunderstorm", label: "Thunderstorm", labelBn: "বজ্রঝড়", icon: "storm" },
  snow: { condition: "snow", label: "Snow", labelBn: "তুষারপাত", icon: "snow" },
};

export function weatherCodeToCondition(code: number): WeatherCondition {
  if (code === 0) return "clear";
  if (code === 1 || code === 2) return "partly-cloudy";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if ([51, 53, 55, 56, 57].includes(code)) return "drizzle";
  if ([61, 63, 66, 80, 81].includes(code)) return "rain";
  if ([65, 67, 82].includes(code)) return "heavy-rain";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snow";
  if ([95, 96, 99].includes(code)) return "thunderstorm";
  return "cloudy";
}

export function getWeatherConditionInfo(condition: WeatherCondition): WeatherConditionInfo {
  return CONDITION_INFO[condition];
}

export function windDirectionLabel(degrees: number): string {
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.round((((degrees % 360) + 360) % 360) / 45) % 8;
  return directions[index] ?? "N";
}

export interface TravelConsideration {
  id: string;
  tone: "info" | "warn" | "good";
  title: string;
  titleBn: string;
  detail: string;
  detailBn: string;
}

export function getTravelConsiderations(
  snapshot: Pick<WeatherSnapshot, "current" | "hourly" | "daily">,
): TravelConsideration[] {
  const notes: TravelConsideration[] = [];
  const next12 = snapshot.hourly.slice(0, 12);
  const maxRain = Math.max(0, ...next12.map((point) => point.precipitationProbabilityPct));
  const today = snapshot.daily[0];

  if (maxRain >= 60) {
    notes.push({
      id: "rain-likely",
      tone: "warn",
      title: "Rain likely in the next 12 hours",
      titleBn: "আগামী ১২ ঘণ্টায় বৃষ্টির সম্ভাবনা বেশি",
      detail: `Peak chance ${Math.round(maxRain)}%. Carry rain cover and allow extra time for slower roads and traffic.`,
      detailBn: `সর্বোচ্চ সম্ভাবনা ${Math.round(maxRain)}%। রেইনকোট বা ছাতা রাখুন এবং রাস্তায় ধীর গতির জন্য বাড়তি সময় নিন।`,
    });
  } else if (maxRain >= 30) {
    notes.push({
      id: "rain-chance",
      tone: "info",
      title: "Chance of rain later",
      titleBn: "পরে বৃষ্টির সম্ভাবনা আছে",
      detail: `Peak chance ${Math.round(maxRain)}% in the next 12 hours. A light rain cover is worth keeping handy.`,
      detailBn: `আগামী ১২ ঘণ্টায় সর্বোচ্চ সম্ভাবনা ${Math.round(maxRain)}%। হালকা বর্ষাতি সঙ্গে রাখা ভালো।`,
    });
  }

  if (snapshot.current.visibilityM !== null && snapshot.current.visibilityM < 3000) {
    notes.push({
      id: "low-visibility",
      tone: "warn",
      title: "Low visibility",
      titleBn: "কম দৃশ্যমানতা",
      detail: `Visibility is about ${(snapshot.current.visibilityM / 1000).toFixed(1)} km. Drivers and cyclists should slow down and use lights.`,
      detailBn: `দৃশ্যমানতা প্রায় ${(snapshot.current.visibilityM / 1000).toFixed(1)} কিমি। চালক ও সাইকেলচালকেরা গতি কমিয়ে লাইট ব্যবহার করুন।`,
    });
  }

  if (snapshot.current.feelsLikeC >= 36) {
    notes.push({
      id: "heat",
      tone: "warn",
      title: "Hot conditions",
      titleBn: "গরম আবহাওয়া",
      detail: "Carry water, prefer shaded walking routes, and avoid unnecessary midday exertion.",
      detailBn: "পানি সঙ্গে রাখুন, ছায়াযুক্ত পথ বেছে নিন এবং দুপুরে অপ্রয়োজনীয় পরিশ্রম এড়িয়ে চলুন।",
    });
  } else if (snapshot.current.feelsLikeC <= 11) {
    notes.push({
      id: "cool",
      tone: "info",
      title: "Cool conditions, especially morning and night",
      titleBn: "বিশেষত সকালে ও রাতে ঠান্ডা",
      detail: "A light layer helps for early starts, especially for two-wheeler riders and morning walkers.",
      detailBn: "ভোরের যাত্রা, দুই চাকার যান ও সকালের হাঁটার জন্য হালকা গরম কাপড় সঙ্গে রাখুন।",
    });
  }

  if (snapshot.current.windSpeedKph >= 35) {
    notes.push({
      id: "wind",
      tone: "warn",
      title: "Strong wind",
      titleBn: "জোরালো বাতাস",
      detail: "Expect slower crossings on bridges and exposed roads, and take care on two-wheelers.",
      detailBn: "সেতু ও খোলা রাস্তায় গতি কমতে পারে; দুই চাকার যানে সতর্ক থাকুন।",
    });
  }

  if (notes.length === 0) {
    const summary = today
      ? `Today's range is ${Math.round(today.minC)}–${Math.round(today.maxC)}°C with no strong rain, wind, or visibility signal in this forecast.`
      : "No strong rain, wind, or visibility signal in this forecast.";
    notes.push({
      id: "clear",
      tone: "good",
      title: "Nothing unusual for travel",
      titleBn: "যাতায়াতের জন্য অস্বাভাবিক কিছু নেই",
      detail: summary,
      detailBn: "এই পূর্বাভাসে বৃষ্টি, বাতাস বা দৃশ্যমানতার বড় কোনো সংকেত নেই।",
    });
  }
  return notes.slice(0, 4);
}

export function formatForecastHourLabel(isoTime: string): string {
  const hour = isoTime.slice(11, 13);
  return `${hour}:00`;
}

export function maxPrecipProbability(points: Pick<WeatherHourlyPoint | WeatherDailyPoint, "precipitationProbabilityPct">[]): number {
  return Math.max(0, ...points.map((point) => point.precipitationProbabilityPct ?? 0));
}
