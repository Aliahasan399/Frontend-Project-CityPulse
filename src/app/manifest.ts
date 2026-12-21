import type { MetadataRoute } from "next";
import { withBasePath } from "@/lib/deployment";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CityPulse — Dhaka City Companion",
    short_name: "CityPulse",
    description:
      "Urban mobility and public intelligence for Dhaka: weather, air quality, journeys, transit reference, traffic, alerts, and nearby services.",
    start_url: withBasePath("/"),
    scope: withBasePath("/"),
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#071213",
    theme_color: "#071213",
    categories: ["navigation", "utilities", "weather"],
    icons: [
      { src: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: withBasePath("/icons/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: withBasePath("/icons/icon-512-maskable.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Explore map", short_name: "Map", url: withBasePath("/explore") },
      { name: "Journey planner", short_name: "Plan", url: withBasePath("/journeys") },
      { name: "Air quality", short_name: "Air", url: withBasePath("/environment") },
    ],
  };
}
