import type { Metadata } from "next";
import { AnalyticsPageClient } from "@/features/analytics/analytics-page-client";

export const metadata: Metadata = {
  title: "Analytics lab",
  description:
    "Explore live or demonstration city datasets, switch chart types, read the underlying rows, and export CSV, JSON, or a summary with full provenance.",
};

export default function AnalyticsPage() {
  return <AnalyticsPageClient />;
}
