"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/states";
import { TrafficExperience } from "@/features/traffic/traffic-experience";

function TrafficFromParams() {
  const searchParams = useSearchParams();
  return <TrafficExperience initialCorridorId={searchParams.get("corridor") ?? undefined} />;
}

export function TrafficPageClient() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 lg:grid-cols-12">
          <Skeleton className="h-[440px] rounded-[22px] lg:col-span-7" />
          <Skeleton className="h-[440px] rounded-[22px] lg:col-span-5" />
        </div>
      }
    >
      <TrafficFromParams />
    </Suspense>
  );
}
