import type { Metadata } from "next";
import { NearbyPageClient } from "@/features/nearby/nearby-page-client";

export const metadata: Metadata = {
  title: "Nearby essential services",
  description:
    "Find hospitals, pharmacies, police and fire stations, transit stops, parking, and public spaces around a Dhaka location using live OpenStreetMap queries or a labelled demo set.",
};

export default function NearbyPage() {
  return <NearbyPageClient />;
}
