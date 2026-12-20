import type { Metadata } from "next";
import { WeatherExperience } from "@/features/weather/weather-experience";

export const metadata: Metadata = {
  title: "Weather & daily conditions",
  description:
    "Current Dhaka weather, next 24 hours, a seven-day outlook, travel considerations, and forecast source details.",
};

export default function WeatherPage() {
  return <WeatherExperience />;
}
