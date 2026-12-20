"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/states";

export const LazyTimeSeriesChart = dynamic(
  () =>
    import("@/components/charts/time-series-chart").then(
      (module) => module.TimeSeriesChart,
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[260px] w-full" />,
  },
);
