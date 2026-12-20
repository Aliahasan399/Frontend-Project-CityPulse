"use client";

import { Suspense, useMemo } from "react";
import { useSearchParams, type ReadonlyURLSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/states";
import {
  FOCUS_POINT_ID,
  type FocusLocation,
} from "@/features/explore/build-explore-data";
import { ExploreExperience } from "@/features/explore/explore-experience";

function parseFocus(params: ReadonlyURLSearchParams): FocusLocation | null {
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  if (
    params.get("lat") === null ||
    params.get("lng") === null ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < 23.3 ||
    lat > 24.3 ||
    lng < 89.9 ||
    lng > 90.95
  ) {
    return null;
  }
  const rawLabel = params.get("label")?.trim();
  const rawArea = params.get("area")?.trim();
  const rawKind = params.get("kind");
  return {
    label: rawLabel ? rawLabel.slice(0, 120) : "Searched location",
    area: rawArea ? rawArea.slice(0, 80) : "Dhaka",
    coordinates: [lng, lat],
    kind: rawKind === "external" ? "external" : "reference",
  };
}

function ExploreFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-56" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_370px]">
        <Skeleton className="h-[560px] rounded-[22px]" />
        <Skeleton className="h-[560px] rounded-[22px]" />
      </div>
    </div>
  );
}

function ExploreFromParams() {
  const searchParams = useSearchParams();
  const key = searchParams.toString();
  const focus = useMemo(() => parseFocus(searchParams), [searchParams]);
  const selected = searchParams.get("selected");
  const initialSelectedId = selected ?? (focus ? FOCUS_POINT_ID : null);
  return <ExploreExperience key={key} focus={focus} initialSelectedId={initialSelectedId} />;
}

export function ExplorePageClient() {
  return (
    <Suspense fallback={<ExploreFallback />}>
      <ExploreFromParams />
    </Suspense>
  );
}
