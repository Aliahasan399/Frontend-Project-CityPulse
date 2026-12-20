import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Database, FlaskConical, Map, Route, Wind } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Panel } from "@/components/ui/panel";

export const metadata: Metadata = {
  title: "Command center",
};

const modules = [
  { href: "/explore", label: "Explore the city map", icon: Map },
  { href: "/journeys", label: "Plan a journey", icon: Route },
  { href: "/environment", label: "Check air quality", icon: Wind },
  { href: "/sources", label: "Review data sources", icon: Database },
];

export default function HomePage() {
  return (
    <>
      <PageHeader
        kicker="Dhaka city desk"
        title="Understand your city. Move smarter."
        description="CityPulse brings air, weather, transport, and daily decisions into one place. The command center is being connected — use the links below to explore the foundation."
      />
      <div className="grid gap-4 lg:grid-cols-12">
        <Panel
          title="A clear line between real and simulated"
          description="Weather and air quality can be live. Traffic, transit, routing, and alerts are demonstration data until a documented public feed exists."
          className="lg:col-span-7"
        >
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/sources"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink"
            >
              Data sources <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              href="/settings"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-line-strong px-4 text-sm font-medium text-ink"
            >
              Open settings
            </Link>
          </div>
        </Panel>
        <Panel title="Start exploring" className="lg:col-span-5">
          <ul className="space-y-1">
            {modules.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm font-medium text-ink hover:bg-surface-2"
                >
                  <item.icon aria-hidden="true" className="size-4 text-accent" />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel className="lg:col-span-12">
          <div className="flex items-start gap-3 text-sm text-muted">
            <FlaskConical aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
            <p>
              Demonstration mode is on by default so every module is explorable. Switch to available data from
              the banner to use live Open-Meteo readings for Dhaka.
            </p>
          </div>
        </Panel>
      </div>
    </>
  );
}
