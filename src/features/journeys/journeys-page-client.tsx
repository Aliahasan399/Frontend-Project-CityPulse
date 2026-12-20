"use client";

import { Suspense } from "react";
import { useSearchParams, type ReadonlyURLSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/states";
import { GAZETTEER_BY_ID } from "@/data/gazetteer";
import {
  ALL_TRAVEL_MODES,
  JOURNEY_PREFERENCES,
} from "@/lib/routing";
import {
  JourneysExperience,
  type InitialJourneyPlan,
} from "@/features/journeys/journeys-experience";
import type { JourneyPreference, TravelMode } from "@/types/domain";

function parsePlan(params: ReadonlyURLSearchParams): InitialJourneyPlan {
  const from = params.get("from");
  const to = params.get("to");
  const originId = from && GAZETTEER_BY_ID[from] ? from : "uttara-north";
  const destinationId = to && GAZETTEER_BY_ID[to] && to !== originId ? to : "motijheel";
  const rawTime = params.get("time");
  const departureTime = rawTime && /^\d{2}:\d{2}$/.test(rawTime) ? rawTime : "09:00";
  const rawPref = params.get("pref");
  const preference: JourneyPreference =
    rawPref && JOURNEY_PREFERENCES.includes(rawPref as JourneyPreference)
      ? (rawPref as JourneyPreference)
      : "fastest";
  const rawModes = params.get("modes");
  const parsedModes = rawModes
    ? (rawModes.split(",").filter((mode) => ALL_TRAVEL_MODES.includes(mode as TravelMode)) as TravelMode[])
    : [];
  const modes = parsedModes.length > 0 ? parsedModes : ALL_TRAVEL_MODES;
  return { originId, destinationId, departureTime, preference, modes };
}

function JourneysFromParams() {
  const searchParams = useSearchParams();
  const key = searchParams.toString();
  const plan = parsePlan(searchParams);
  return <JourneysExperience key={key} initialPlan={plan} />;
}

export function JourneysPageClient() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 lg:grid-cols-12">
          <Skeleton className="h-[520px] rounded-[22px] lg:col-span-4" />
          <Skeleton className="h-[520px] rounded-[22px] lg:col-span-8" />
        </div>
      }
    >
      <JourneysFromParams />
    </Suspense>
  );
}
