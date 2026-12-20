import type { Metadata } from "next";
import { TransitExperience } from "@/features/transit/transit-experience";

export const metadata: Metadata = {
  title: "Public transport",
  description:
    "Dhaka metro, bus, and commuter rail reference routes with stops, illustrative timetables, fare bands, and clear demo-data labels.",
};

export default function TransitPage() {
  return <TransitExperience />;
}
