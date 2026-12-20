import type { Metadata } from "next";
import { DashboardExperience } from "@/features/dashboard/dashboard-experience";

export const metadata: Metadata = {
  title: "Command center",
  description:
    "CityPulse for Dhaka: weather, air quality, transport, traffic, alerts, travel comparison, and personal commute shortcuts in one clear city view.",
};

export default function HomePage() {
  return <DashboardExperience />;
}
