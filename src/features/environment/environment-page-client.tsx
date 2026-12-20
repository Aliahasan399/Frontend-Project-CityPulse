"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/states";
import { EnvironmentExperience } from "@/features/environment/environment-experience";

function EnvironmentFromParams() {
  const searchParams = useSearchParams();
  return <EnvironmentExperience initialStationId={searchParams.get("station") ?? undefined} />;
}

export function EnvironmentPageClient() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 lg:grid-cols-12">
          <Skeleton className="h-[420px] rounded-[22px] lg:col-span-7" />
          <Skeleton className="h-[420px] rounded-[22px] lg:col-span-5" />
        </div>
      }
    >
      <EnvironmentFromParams />
    </Suspense>
  );
}
