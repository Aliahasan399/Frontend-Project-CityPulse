import type { Metadata } from "next";
import { SourcesExperience } from "@/features/sources/sources-experience";

export const metadata: Metadata = {
  title: "Data sources & transparency",
  description:
    "Every dataset behind CityPulse: provider, source URL, licence, update cadence, coverage, units, and whether it is live, delayed, historical, or simulated.",
};

export default function SourcesPage() {
  return <SourcesExperience />;
}
