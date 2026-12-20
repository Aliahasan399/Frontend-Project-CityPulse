"use client";

import Link from "next/link";
import {
  Accessibility,
  ArrowRight,
  CheckCircle2,
  Database,
  ExternalLink,
  FlaskConical,
  Gauge,
  Info,
  Layers,
  LockKeyhole,
  ShieldCheck,
  TriangleAlert,
  Wind,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { BrandMark } from "@/components/shared/brand-mark";
import { DataStatusBadge, Pill } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { useTranslation } from "@/i18n/useTranslation";
import type { TranslationKey } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";

const REPO_URL =
  process.env.NEXT_PUBLIC_REPOSITORY_URL ?? "https://github.com/Aliahasan399/Frontend-Project-CityPulse";

const STACK = [
  { name: "Next.js (App Router)", version: "16.5.3", role: "SSR shells, metadata, routing" },
  { name: "React", version: "19.3.1", role: "UI and client interactivity" },
  { name: "TypeScript", version: "5.9.3 · strict", role: "Domain types and compile-time safety" },
  { name: "Tailwind CSS", version: "4.3.5", role: "Utilities over CSS custom-property tokens" },
  { name: "MapLibre GL JS", version: "6.23.0", role: "WebGL2 maps, clustered GeoJSON layers" },
  { name: "Recharts", version: "3.11.3", role: "Lazy-loaded interactive charts" },
  { name: "TanStack Query", version: "5.x", role: "External data caching and cancellation" },
  { name: "Zustand", version: "5.x", role: "Small persisted client preferences" },
  { name: "Dexie / IndexedDB", version: "4.x", role: "Places, journeys, reports, favorites, notes" },
  { name: "Zod + React Hook Form", version: "4.x / 7.x", role: "Runtime validation and forms" },
  { name: "Vitest + Testing Library", version: "5.x / 16.x", role: "Unit and component tests" },
  { name: "Playwright + axe-core", version: "1.66 / 4.14", role: "Browser workflows and accessibility scans" },
];

const MODULE_STATUS: Array<{ key: "live" | "demo" | "local" | "mixed"; label: TranslationKey; href: string }> = [
  { key: "mixed", label: "about.mod.command", href: "/" },
  { key: "mixed", label: "about.mod.explore", href: "/explore" },
  { key: "demo", label: "about.mod.journeys", href: "/journeys" },
  { key: "demo", label: "about.mod.transit", href: "/transit" },
  { key: "demo", label: "about.mod.traffic", href: "/traffic" },
  { key: "mixed", label: "about.mod.environment", href: "/environment" },
  { key: "mixed", label: "about.mod.weather", href: "/weather" },
  { key: "demo", label: "about.mod.alerts", href: "/alerts" },
  { key: "mixed", label: "about.mod.nearby", href: "/nearby" },
  { key: "mixed", label: "about.mod.analytics", href: "/analytics" },
  { key: "local", label: "about.mod.myCity", href: "/my-city" },
  { key: "local", label: "about.mod.settings", href: "/settings" },
  { key: "mixed", label: "about.mod.sources", href: "/sources" },
];

export function AboutExperience() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader
        kicker={<><Info aria-hidden="true" className="size-4" />{t("nav.about")}</>}
        title={t("page.about.title")}
        description={t("page.about.description")}
        meta={
          <>
            <Pill tone="teal">React · Next.js · TypeScript</Pill>
            <Pill>MapLibre GL JS 6</Pill>
            <Pill>Dhaka, Bangladesh</Pill>
          </>
        }
        actions={
          <>
            <Link href="/sources" className={buttonClasses("primary", "md")}>
              <Database aria-hidden="true" className="size-4" />
              {t("nav.sources")}
            </Link>
            <Link href="/" className={buttonClasses("outline", "md")}>
              {t("notFound.home")}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </>
        }
      />

      <div className="space-y-4">
        <section className="hero-desk relative overflow-hidden rounded-[26px] border border-line p-6 shadow-[var(--shadow-1)] sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-[66ch]">
              <div className="flex items-center gap-2.5">
                <BrandMark size={38} />
                <span className="font-display text-xl font-bold tracking-[-0.03em] text-ink">CityPulse</span>
              </div>
              <h2 className="mt-5 font-display text-[clamp(1.7rem,3vw,2.5rem)] leading-[1.06] font-semibold tracking-[-0.035em] text-ink">
                {t("about.statementTitle")}
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">{t("about.statementBody")}</p>
            </div>
            <ul className="grid shrink-0 gap-2 sm:grid-cols-2 lg:max-w-sm">
              {[
                t("about.principle1"),
                t("about.principle2"),
                t("about.principle3"),
                t("about.principle4"),
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 rounded-2xl border border-line bg-surface/70 px-3.5 py-3 text-[12px] leading-relaxed text-ink">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-teal" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-12">
          <Panel
            className="lg:col-span-7"
            title={t("about.modulesTitle")}
            description={t("about.modulesDesc")}
          >
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {MODULE_STATUS.map((item) => (
                <li key={item.href + item.label}>
                  <Link
                    href={item.href}
                    className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2/40 px-3 py-2.5 text-[13px] text-ink transition-colors hover:border-line-strong hover:bg-surface-2"
                  >
                    <span className="min-w-0 truncate font-medium">{t(item.label)}</span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                        item.key === "live" && "border-teal/30 bg-teal-soft text-teal",
                        item.key === "demo" && "border-accent/30 bg-accent-soft text-accent",
                        item.key === "local" && "border-line bg-surface-3 text-muted",
                        item.key === "mixed" && "border-info/30 bg-info-soft text-info",
                      )}
                    >
                      {t(`about.kind.${item.key}`)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed text-faint">{t("about.modulesNote")}</p>
          </Panel>

          <Panel
            className="lg:col-span-5"
            title={t("about.truthTitle")}
            description={t("about.truthDesc")}
          >
            <div className="space-y-3">
              <div className="rounded-2xl border border-teal/25 bg-teal-soft/50 p-3.5">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                  <Wind aria-hidden="true" className="size-4 text-teal" />
                  {t("about.kind.live")}
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{t("about.truthLive")}</p>
              </div>
              <div className="rounded-2xl border border-accent/25 bg-accent-soft/50 p-3.5">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                  <FlaskConical aria-hidden="true" className="size-4 text-accent" />
                  {t("about.kind.demo")}
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{t("about.truthDemo")}</p>
              </div>
              <div className="rounded-2xl border border-line bg-surface-2/50 p-3.5">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                  <LockKeyhole aria-hidden="true" className="size-4 text-muted" />
                  {t("about.kind.local")}
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{t("about.truthLocal")}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <DataStatusBadge status="live" compact />
              <DataStatusBadge status="delayed" compact />
              <DataStatusBadge status="simulated" compact />
              <DataStatusBadge status="historical" compact />
            </div>
          </Panel>

          <Panel
            className="lg:col-span-12"
            title={t("about.archTitle")}
            description={t("about.archDesc")}
          >
            <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
              <ol className="flex flex-col gap-2">
                {[
                  { n: "01", title: t("about.archStep1Title"), body: t("about.archStep1Body") },
                  { n: "02", title: t("about.archStep2Title"), body: t("about.archStep2Body") },
                  { n: "03", title: t("about.archStep3Title"), body: t("about.archStep3Body") },
                  { n: "04", title: t("about.archStep4Title"), body: t("about.archStep4Body") },
                ].map((step) => (
                  <li key={step.n} className="flex gap-3 rounded-2xl border border-line bg-surface-2/40 p-3.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-3 font-display text-[12px] font-bold text-muted tabular">
                      {step.n}
                    </span>
                    <div>
                      <p className="text-[13px] font-semibold text-ink">{step.title}</p>
                      <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="flex flex-col gap-2">
                {[
                  { icon: Layers, title: t("about.flowUiTitle"), body: t("about.flowUiBody") },
                  { icon: Gauge, title: t("about.flowDataTitle"), body: t("about.flowDataBody") },
                  { icon: Database, title: t("about.flowLocalTitle"), body: t("about.flowLocalBody") },
                  { icon: ShieldCheck, title: t("about.flowOfflineTitle"), body: t("about.flowOfflineBody") },
                ].map((item) => (
                  <div key={item.title} className="flex-1 rounded-2xl border border-line bg-surface-2/40 p-3.5">
                    <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                      <item.icon aria-hidden="true" className="size-4 text-accent" />
                      {item.title}
                    </p>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted">{item.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          <Panel
            className="lg:col-span-5"
            title={t("about.stackTitle")}
            description={t("about.stackDesc")}
          >
            <ul className="divide-y divide-line">
              {STACK.map((item) => (
                <li key={item.name} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-[13px] font-medium text-ink">{item.name}</p>
                    <p className="text-[11px] text-muted">{item.role}</p>
                  </div>
                  <span className="shrink-0 rounded-lg border border-line bg-surface-2 px-2 py-1 font-mono text-[10.5px] text-muted">
                    {item.version}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>

          <div className="space-y-4 lg:col-span-7">
            <Panel
              title={t("about.qualityTitle")}
              description={t("about.qualityDesc")}
            >
              <ul className="space-y-2.5 text-[13px] leading-relaxed text-muted">
                {[
                  t("about.quality1"),
                  t("about.quality2"),
                  t("about.quality3"),
                  t("about.quality4"),
                  t("about.quality5"),
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Accessibility aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-teal" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                <a
                  href={`${REPO_URL}/blob/main/docs/PORTFOLIO_REPORT.md`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses("outline", "sm")}
                >
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                  {t("about.reportLink")}
                </a>
                <a
                  href={`${REPO_URL}#readme`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses("ghost", "sm")}
                >
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                  {t("about.readmeLink")}
                </a>
              </div>
            </Panel>

            <Panel
              title={t("about.limitsTitle")}
              description={t("about.limitsDesc")}
              action={<TriangleAlert aria-hidden="true" className="size-4 text-warn" />}
            >
              <ul className="list-disc space-y-2 pl-4 text-[13px] leading-relaxed text-muted">
                {[
                  t("about.limit1"),
                  t("about.limit2"),
                  t("about.limit3"),
                  t("about.limit4"),
                  t("about.limit5"),
                ].map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Panel>
          </div>

          <Panel className="lg:col-span-12" title={t("about.ctaTitle")} description={t("about.ctaDesc")}>
            <div className="flex flex-wrap gap-2">
              <Link href="/" className={buttonClasses("primary", "md")}>
                {t("notFound.home")}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <Link href="/explore" className={buttonClasses("outline", "md")}>
                {t("notFound.explore")}
              </Link>
              <Link href="/sources" className={buttonClasses("outline", "md")}>
                {t("nav.sources")}
              </Link>
              <Link href="/my-city" className={buttonClasses("ghost", "md")}>
                {t("nav.myCity")}
              </Link>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
