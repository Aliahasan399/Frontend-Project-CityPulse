import type { Metadata } from "next";
import { ExplorePageClient } from "@/features/explore/explore-page-client";

export const metadata: Metadata = {
  title: "Explore map",
  description:
    "Explore Dhaka through traffic, transit, air-quality, incident, and service layers on an interactive MapLibre map, with an accessible list view.",
};

export default function ExplorePage() {
  return <ExplorePageClient />;
}
