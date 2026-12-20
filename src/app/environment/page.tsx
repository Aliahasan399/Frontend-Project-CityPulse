import type { Metadata } from "next";
import { EnvironmentPageClient } from "@/features/environment/environment-page-client";

export const metadata: Metadata = {
  title: "Air & environment",
  description:
    "Dhaka air-quality dashboard with AQI category guidance, pollutant detail, station context, and a seven-day hourly history.",
};

export default function EnvironmentPage() {
  return <EnvironmentPageClient />;
}
