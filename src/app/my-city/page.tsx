import type { Metadata } from "next";
import { MyCityExperience } from "@/features/my-city/my-city-experience";

export const metadata: Metadata = {
  title: "My City",
  description:
    "Your private local-first workspace: saved places, journeys with notes, favorite routes and corridors, recent searches, and a commute comparison with explicit assumptions.",
};

export default function MyCityPage() {
  return <MyCityExperience />;
}
