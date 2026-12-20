import type { Metadata } from "next";
import { AlertsPageClient } from "@/features/alerts/alerts-page-client";

export const metadata: Metadata = {
  title: "Incident & alert center",
  description:
    "Demonstration Dhaka city alerts with category, area, and severity filters, plus private incident notes stored only in this browser.",
};

export default function AlertsPage() {
  return <AlertsPageClient />;
}
