"use client";

import { Suspense } from "react";
import { useSearchParams, type ReadonlyURLSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/states";
import { PLACE_CATEGORIES } from "@/lib/places";
import {
  NearbyExperience,
  type NearbyInitial,
} from "@/features/nearby/nearby-experience";
import type { Coordinates, PlaceCategory } from "@/types/domain";

const CATEGORY_SET = new Set<string>(PLACE_CATEGORIES.map((item) => item.id));

function parseInitial(params: ReadonlyURLSearchParams): NearbyInitial {
  const rawCategory = params.get("category");
  const category: PlaceCategory =
    rawCategory && CATEGORY_SET.has(rawCategory) ? (rawCategory as PlaceCategory) : "hospital";
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  const valid =
    params.get("lat") !== null &&
    params.get("lng") !== null &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 23.3 &&
    lat <= 24.3 &&
    lng >= 89.9 &&
    lng <= 90.95;
  const center: Coordinates | null = valid ? [lng, lat] : null;
  const label = params.get("label")?.trim().slice(0, 80) || null;
  return { category, center, centerLabel: center ? label ?? "Searched location" : null };
}

function NearbyFromParams() {
  const searchParams = useSearchParams();
  const key = searchParams.toString();
  const initial = parseInitial(searchParams);
  return <NearbyExperience key={key} initial={initial} />;
}

export function NearbyPageClient() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-28 rounded-[22px]" />
          <div className="grid gap-4 lg:grid-cols-12">
            <Skeleton className="h-[460px] rounded-[22px] lg:col-span-7" />
            <Skeleton className="h-[460px] rounded-[22px] lg:col-span-5" />
          </div>
        </div>
      }
    >
      <NearbyFromParams />
    </Suspense>
  );
}
