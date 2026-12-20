"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  Filter,
  Search,
  ShieldAlert,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataStatusBadge, Pill } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { EmptyState, InlineNotice } from "@/components/ui/states";
import { DATA_SOURCES } from "@/data/sources";
import { useTranslation } from "@/i18n/useTranslation";
import { safeExternalUrl, cn } from "@/lib/utils";
import type { DataStatus, SourceMeta } from "@/types/domain";

const STATUS_FILTERS: Array<"all" | DataStatus> = ["all", "live", "delayed", "historical", "simulated"];

function DatasetCard({ source }: { source: SourceMeta }) {
  const { t } = useTranslation();
  const sourceUrl = safeExternalUrl(source.sourceUrl);
  const isTimeBound = source.status !== "historical" && source.status !== "simulated";

  return (
    <article id={source.id} className="panel scroll-mt-24 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <DataStatusBadge status={source.status} compact />
            <Pill>{source.provider}</Pill>
          </div>
          <h2 className="font-display text-xl leading-tight font-semibold tracking-[-0.015em] text-ink">
            {source.dataset}
          </h2>
        </div>
        {sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses("outline", "sm")}
            aria-label={`${t("sources.sourceLink")}: ${source.dataset}`}
          >
            <ExternalLink aria-hidden="true" className="size-3.5" />
            {t("sources.sourceLink")}
          </a>
        ) : null}
      </div>

      {source.notes ? (
        <p className="mt-3 rounded-xl border border-line bg-surface-2/45 px-3.5 py-3 text-[13px] leading-relaxed text-muted">
          {source.notes}
        </p>
      ) : null}

      <dl className="mt-4 grid gap-x-6 sm:grid-cols-2">
        {[
          [t("sources.provider"), source.provider],
          [t("sources.updateInterval"), source.updateInterval],
          [t("sources.coverage"), source.geographicCoverage],
          [t("sources.licence"), source.license],
          [t("sources.attribution"), source.attribution],
          [
            t("sources.observed"),
            isTimeBound ? t("sources.observedRuntime") : source.status === "simulated" ? t("sources.relativeDemo") : t("sources.notTimeBound"),
          ],
          [t("sources.retrieved"), isTimeBound ? t("sources.observedRuntime") : t("sources.notTimeBound")],
        ].map(([label, value]) => (
          <div key={label} className="border-b border-line py-2.5 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0">
            <dt className="text-[11px] font-medium text-faint">{label}</dt>
            <dd className="mt-0.5 text-[13px] leading-relaxed font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      {source.units && Object.keys(source.units).length > 0 ? (
        <div className="mt-3">
          <p className="text-[11px] font-medium text-faint">{t("sources.units")}</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {Object.entries(source.units).map(([key, value]) => (
              <li
                key={key}
                className="rounded-lg border border-line bg-surface-2 px-2 py-1 text-[11px] text-muted"
              >
                <span className="font-medium text-ink">{key}</span>: {value}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="mt-4 break-all font-mono text-[10.5px] leading-relaxed text-faint">
        {source.sourceUrl}
      </p>
    </article>
  );
}

export function SourcesExperience() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<"all" | DataStatus>("all");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: DATA_SOURCES.length };
    for (const source of DATA_SOURCES) {
      map[source.status] = (map[source.status] ?? 0) + 1;
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase();
    return DATA_SOURCES.filter((source) => {
      if (filter !== "all" && source.status !== filter) return false;
      if (!needle) return true;
      return `${source.provider} ${source.dataset} ${source.notes ?? ""} ${source.geographicCoverage}`
        .toLowerCase()
        .includes(needle);
    });
  }, [deferredQuery, filter]);

  return (
    <>
      <PageHeader
        kicker={<><Database aria-hidden="true" className="size-4" />{t("nav.sources")}</>}
        title={t("page.sources.title")}
        description={t("page.sources.description")}
        meta={
          <>
            <Pill>{t("sources.count", { count: DATA_SOURCES.length })}</Pill>
            <Pill tone="teal">{counts.live ?? 0} {t("status.live")}</Pill>
            <Pill tone="accent">{counts.simulated ?? 0} {t("status.simulated")}</Pill>
            <Pill>{counts.delayed ?? 0} {t("status.delayed")}</Pill>
            <Pill>{counts.historical ?? 0} {t("status.historical")}</Pill>
          </>
        }
      />

      <div className="space-y-4">
        <Panel bodyClassName="p-0 sm:p-0" className="overflow-hidden">
          <div className="grid divide-line lg:grid-cols-[1.15fr_1fr] lg:divide-x">
            <div className="p-5 sm:p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
                <CheckCircle2 aria-hidden="true" className="size-4 text-teal" />
                {t("sources.introTitle")}
              </h2>
              <p className="mt-2 max-w-[70ch] text-[13px] leading-relaxed text-muted">{t("sources.introBody")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href="/settings" className={buttonClasses("outline", "sm")}>
                  {t("nav.settings")}
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </Link>
                <Link href="/about" className={buttonClasses("ghost", "sm")}>
                  {t("nav.about")}
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </Link>
                <Link href="/analytics" className={buttonClasses("ghost", "sm")}>
                  {t("nav.analytics")}
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
            </div>
            <div className="border-t border-line p-5 sm:p-6 lg:border-t-0">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
                <ShieldAlert aria-hidden="true" className="size-4 text-warn" />
                {t("sources.limitsTitle")}
              </h2>
              <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-muted">
                <li>• {t("sources.limit1")}</li>
                <li>• {t("sources.limit2")}</li>
                <li>• {t("sources.limit3")}</li>
                <li>• {t("sources.limit4")}</li>
              </ul>
            </div>
          </div>
        </Panel>

        <Panel
          title={t("sources.directoryTitle")}
          description={t("sources.directoryDesc")}
          action={<Pill>{t("sources.showing", { count: filtered.length })}</Pill>}
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("sources.filterLabel")}>
              <Filter aria-hidden="true" className="mr-1 size-4 text-muted" />
              {STATUS_FILTERS.map((status) => (
                <button
                  key={status}
                  type="button"
                  aria-pressed={filter === status}
                  onClick={() => setFilter(status)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition-colors",
                    filter === status
                      ? "border-accent/55 bg-accent-soft text-ink"
                      : "border-line bg-surface-2 text-muted hover:text-ink",
                  )}
                >
                  {status === "all" ? t("common.all") : t(`status.${status}`)}
                  <span className="text-[10px] text-faint tabular">{counts[status] ?? 0}</span>
                </button>
              ))}
            </div>
            <div className="relative w-full lg:w-72">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label={t("sources.searchLabel")}
                placeholder={t("sources.searchPlaceholder")}
                className="h-10 w-full rounded-xl border border-line bg-surface-2 pr-3 pl-9 text-[13px] text-ink placeholder:text-faint focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-faint">
            <FileText aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            {t("sources.runtimeNote")}
          </p>
        </Panel>

        {filtered.length === 0 ? (
          <Panel>
            <EmptyState
              icon={<Database aria-hidden="true" className="size-5" />}
              title={t("sources.noMatchTitle")}
              description={t("sources.noMatchBody")}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setFilter("all");
                    setQuery("");
                  }}
                  className={buttonClasses("outline", "sm")}
                >
                  {t("alerts.clearFilters")}
                </button>
              }
            />
          </Panel>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {filtered.map((source) => (
              <DatasetCard key={source.id} source={source} />
            ))}
          </div>
        )}

        <Panel bodyClassName="p-4 sm:p-5">
          <InlineNotice tone="neutral" className="text-[12px]">
            {t("sources.footerNote")}
          </InlineNotice>
        </Panel>
      </div>
    </>
  );
}
