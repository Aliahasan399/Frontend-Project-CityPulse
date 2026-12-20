import type { Metadata } from "next";
import { SettingsExperience } from "@/features/settings/settings-experience";

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Theme, language, units, data mode, map style, reduced motion, low-data mode, and local data controls for CityPulse.",
};

export default function SettingsPage() {
  return <SettingsExperience />;
}
