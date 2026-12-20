import type { Metadata } from "next";
import { TrafficPageClient } from "@/features/traffic/traffic-page-client";

export const metadata: Metadata = {
  title: "Traffic intelligence",
  description:
    "Explore demonstration Dhaka traffic corridors, peak-hour profiles, weekly rhythm, and saved commute corridors with clear simulated-data labels.",
};

export default function TrafficPage() {
  return <TrafficPageClient />;
}
