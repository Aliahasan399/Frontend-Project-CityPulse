import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/lib/deployment";
import { getDemoTransitRoutes } from "@/data/demo/transit";

export const dynamic = "force-static";

const STATIC_PATHS = [
  "",
  "explore/",
  "journeys/",
  "transit/",
  "traffic/",
  "environment/",
  "weather/",
  "alerts/",
  "nearby/",
  "analytics/",
  "my-city/",
  "settings/",
  "sources/",
  "about/",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const paths = [
    ...STATIC_PATHS,
    ...getDemoTransitRoutes().map((route) => `transit/${route.id}/`),
  ];
  return paths.map((path) => ({
    url: `${SITE_ORIGIN}${path}`,
    lastModified,
    changeFrequency: path === "" ? "daily" : "weekly",
    priority: path === "" ? 1 : 0.7,
  }));
}
