import type { Metadata } from "next";
import { TransitRouteDetail } from "@/features/transit/transit-route-detail";
import { getDemoTransitRoute } from "@/data/demo/transit";
import { getDemoTransitRoutes } from "@/data/demo/transit";

export function generateStaticParams() {
  return getDemoTransitRoutes().map((route) => ({ id: route.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const route = getDemoTransitRoute(id);
  return {
    title: route ? `${route.code} · ${route.name}` : "Transit route",
    description: route
      ? `Stops, demo timetable, fare band, and source status for ${route.name}.`
      : "Transit route details in CityPulse.",
  };
}

export default async function TransitRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TransitRouteDetail routeId={id} />;
}
