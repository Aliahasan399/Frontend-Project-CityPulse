"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/states";
import {
  AnalyticsExperience,
  type AnalyticsChartKind,
  type AnalyticsInitial,
  type AnalyticsMetric,
  type AnalyticsRange,
} from "@/features/analytics/analytics-experience";

const METRICS: AnalyticsMetric[] = ["traffic-index", "aqi", "pm25", "temperature"];
const RANGES: AnalyticsRange[] = ["24h", "7d"];
const CHARTS: AnalyticsChartKind[] = ["area", "line", "bar"];

function parseInitial(raw: URLSearchParams): AnalyticsInitial {
  const metric = raw.get("metric");
  const range = raw.get("range");
  const chart = raw.get("chart");
  return {
    metric: metric && METRICS.includes(metric as AnalyticsMetric) ? (metric as AnalyticsMetric) : "traffic-index",
    area: raw.get("area") ?? "citywide",
    range: range && RANGES.includes(range as AnalyticsRange) ? (range as AnalyticsRange) : "24h",
    chart: chart && CHARTS.includes(chart as AnalyticsChartKind) ? (chart as AnalyticsChartKind) : "area",
  };
}

function AnalyticsFromParams() {
  const searchParams = useSearchParams();
  const initial = parseInitial(new URLSearchParams(searchParams.toString()));
  return <AnalyticsExperience initial={initial} />;
}

export function AnalyticsPageClient() {
  return (
    <Suspense fallback={<Skeleton className="h-[560px] rounded-[22px]" />}>
      <AnalyticsFromParams />
    </Suspense>
  );
}
