"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bookmark, FlaskConical, Route as RouteIcon } from "lucide-react";
import { DataStatusBadge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { GAZETTEER_BY_ID } from "@/data/gazetteer";
import { useIsHydrated } from "@/hooks/use-hydrated";
import { useSavedJourneys, useSavedPlaces } from "@/hooks/use-local-data";
import { useTranslation } from "@/i18n/useTranslation";
import { formatCurrencyBdt, formatNumber } from "@/lib/format";
import { ALL_TRAVEL_MODES, planJourneys } from "@/lib/routing";
import { useAppStore } from "@/store/app-store";
import { dhakaClock } from "@/features/dashboard/travel-widget";

export function CommuteWidget() {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const setDataMode = useAppStore((state) => state.setDataMode);
  const commuteConfig = useAppStore((state) => state.commuteConfig);
  const savedPlaces = useSavedPlaces();
  const savedJourneys = useSavedJourneys();
  const [now] = useState(() => new Date());
  const hydrated = useIsHydrated();

  const origin = commuteConfig ? GAZETTEER_BY_ID[commuteConfig.fromId] : undefined;
  const destination = commuteConfig ? GAZETTEER_BY_ID[commuteConfig.toId] : undefined;
  const departureTime = dhakaClock(now);
  const modes = commuteConfig?.modes.length ? commuteConfig.modes : ALL_TRAVEL_MODES;

  const bestOption = useMemo(() => {
    if (dataMode !== "demo" || !origin || !destination) return null;
    return (
      planJourneys({
        originId: origin.id,
        destinationId: destination.id,
        departureTime,
        modes,
        preference: "fastest",
        now,
      })[0] ?? null
    );
  }, [dataMode, departureTime, destination, modes, now, origin]);

  const plannerHref =
    origin && destination
      ? `/journeys?from=${origin.id}&to=${destination.id}&time=${encodeURIComponent(departureTime)}&pref=fastest&modes=${modes.join(",")}`
      : "/journeys";

  return (
    <Panel
      className="h-full"
      title={t("dash.commuteTitle")}
      description={t("dash.commuteDesc")}
      action={
        <Link href="/my-city" className={buttonClasses("ghost", "sm")}>
          {t("nav.myCity")}
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      }
    >
      {!hydrated ? (
        <div className="space-y-3" role="status" aria-label={t("common.loading")}>
          <div className="h-12 animate-pulse rounded-xl bg-surface-3/70" />
          <div className="h-24 animate-pulse rounded-xl bg-surface-3/70" />
        </div>
      ) : !commuteConfig || !origin || !destination ? (
        <div className="flex h-full flex-col">
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface-2/40 px-4 py-5">
            <span className="mb-3 flex size-10 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <RouteIcon aria-hidden="true" className="size-4" />
            </span>
            <p className="text-sm font-semibold text-ink">{t("dash.commuteEmptyTitle")}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">{t("dash.commuteEmptyBody")}</p>
            <Link href="/my-city#commute" className={buttonClasses("primary", "sm", "mt-4")}>
              {t("dash.commuteSetup")}
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-line bg-surface-2/50 px-3.5 py-2.5">
              <dt className="flex items-center gap-1 text-[10px] text-muted">
                <Bookmark aria-hidden="true" className="size-3" />
                {t("dash.commuteSavedPlaces")}
              </dt>
              <dd className="mt-1 font-display text-xl font-semibold text-ink tabular">
                {formatNumber(savedPlaces.length, language)}
              </dd>
            </div>
            <div className="rounded-2xl border border-line bg-surface-2/50 px-3.5 py-2.5">
              <dt className="text-[10px] text-muted">{t("dash.commuteSavedJourneys")}</dt>
              <dd className="mt-1 font-display text-xl font-semibold text-ink tabular">
                {formatNumber(savedJourneys.length, language)}
              </dd>
            </div>
          </dl>
        </div>
      ) : dataMode === "live" ? (
        <div className="flex h-full min-h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface-2/40 px-5 py-6 text-center">
          <span className="mb-3 flex size-10 items-center justify-center rounded-2xl bg-surface-3 text-muted">
            <FlaskConical aria-hidden="true" className="size-4" />
          </span>
          <p className="text-sm font-semibold text-ink">
            {origin.name} → {destination.name}
          </p>
          <p className="mt-1 max-w-[36ch] text-[12px] leading-relaxed text-muted">
            {t("dash.commuteLiveNote")}
          </p>
          <Button size="sm" className="mt-4" onClick={() => setDataMode("demo")}>
            {t("mode.useDemo")}
          </Button>
        </div>
      ) : (
        <>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="truncate text-[13px] font-semibold text-ink">
              {origin.name} → {destination.name}
            </p>
            <DataStatusBadge status="simulated" compact />
          </div>
          {bestOption ? (
            <>
              <div className="rounded-2xl border border-line bg-surface-2/50 p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg leading-tight font-semibold text-ink">
                      {bestOption.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {t("dash.commuteDepart", { time: departureTime })} ·{" "}
                      {t("dash.commuteArrive", { time: bestOption.arrivalTime })}
                    </p>
                  </div>
                  <p className="font-display text-2xl leading-none font-semibold text-ink tabular">
                    {formatNumber(bestOption.durationMinutes, language)} min
                  </p>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 text-[11px]">
                  <div>
                    <dt className="text-faint">{t("journeys.cost")}</dt>
                    <dd className="mt-0.5 font-semibold text-ink tabular">
                      {bestOption.fareBdt === 0
                        ? t("journeys.free")
                        : formatCurrencyBdt(bestOption.fareBdt, language)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-faint">{t("journeys.transfers")}</dt>
                    <dd className="mt-0.5 font-semibold text-ink tabular">
                      {formatNumber(bestOption.transfers, language)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-faint">{t("dash.commuteDays")}</dt>
                    <dd className="mt-0.5 font-semibold text-ink tabular">
                      {commuteConfig.daysPerWeek}/week
                    </dd>
                  </div>
                </dl>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-faint">{t("dash.commuteNote")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={plannerHref} className={buttonClasses("outline", "sm")}>
                  {t("dash.commuteOpenPlanner")}
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
            </>
          ) : (
            <p className="rounded-2xl border border-dashed border-line px-4 py-5 text-[12px] text-muted">
              {t("dash.commuteNoRoute")}
            </p>
          )}
        </>
      )}
    </Panel>
  );
}
