import type { Metadata } from "next";
import { JourneysPageClient } from "@/features/journeys/journeys-page-client";

export const metadata: Metadata = {
  title: "Journey planner",
  description:
    "Compare demonstration Dhaka journey options by time, fare, walking, transfers, and emissions. Shareable links, saved journeys, and transparent assumptions.",
};

export default function JourneysPage() {
  return <JourneysPageClient />;
}
