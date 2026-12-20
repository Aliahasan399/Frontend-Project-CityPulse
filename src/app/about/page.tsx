import type { Metadata } from "next";
import { AboutExperience } from "@/features/about/about-experience";

export const metadata: Metadata = {
  title: "About CityPulse",
  description:
    "How CityPulse is designed and engineered: product principles, feature status, architecture, technology stack, honest limitations, and privacy approach.",
};

export default function AboutPage() {
  return <AboutExperience />;
}
