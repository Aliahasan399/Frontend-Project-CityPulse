"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/states";
import { AlertsExperience } from "@/features/alerts/alerts-experience";

function AlertsFromParams() {
  const searchParams = useSearchParams();
  return <AlertsExperience initialAlertId={searchParams.get("alert") ?? undefined} />;
}

export function AlertsPageClient() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 lg:grid-cols-12">
          <Skeleton className="h-[520px] rounded-[22px] lg:col-span-7" />
          <Skeleton className="h-[520px] rounded-[22px] lg:col-span-5" />
        </div>
      }
    >
      <AlertsFromParams />
    </Suspense>
  );
}
