"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Clock3, FlaskConical, Gauge } from "lucide-react";
import { DataStatusBadge, Pill } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { GAZETTEER_BY_ID } from "@/data/gazetteer";
import { useIsHydrated } from "@/hooks/use-hydrated";
import { useTranslation } from "@/i18n/useTranslation";
import { formatCurrencyBdt, formatNumber } from "@/lib/format";
import { ALL_TRAVEL_MODES, MODE_COLORS, planJourneys } from "@/lib/routing";
import { useAppStore } from "@/store/app-store";

export function dhakaClock(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function TravelWidget({ compact }: { compact: boolean }) {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const setDataMode = useAppStore((state) => state.setDataMode);
  const commuteConfig = useAppStore((state) => state.commuteConfig);
  const [now] = useState(() => new Date());
  const hydrated = useIsHydrated();

  const originId =
    commuteConfig && GAZETTEER_BY_ID[commuteConfig.fromId] ? commuteConfig.fromId : "uttara-north";
  const destinationId =
    commuteConfig && GAZETTEER_BY_ID[commuteConfig.toId] ? commuteConfig.toId : "motijheel";
  const origin = GAZETTEER_BY_ID[originId];
  const destination = GAZETTEER_BY_ID[destinationId];
  const modes = commuteConfig?.modes.length ? commuteConfig.modes : ALL_TRAVEL_MODES;
  const departureTime = dhakaClock(now);
  const query = new URLSearchParams({
    from: originId,
    to: destinationId,
    time: departureTime,
    pref: "fastest",
    modes: modes.join(","),
  }).toString();

  const options = useMemo(
    () =>
      planJourneys({
        originId,
        destinationId,
        departureTime,
        modes,
        preference: "fastest",
        now,
      }).slice(0, 3),
    [departureTime, destinationId, modes, now, originId],
  );

  const maxDuration = Math.max(1, ...options.map((option) => option.durationMinutes));

  return (
    <Panel
      className="h-full"
      title={t("dash.travelTitle")}
      description={
        origin && destination && hydrated
          ? `${origin.name} → ${destination.name} · ${t("dash.travelAt", { time: departureTime })}`
          : t("dash.travelDesc")
      }
      action={<DataStatusBadge status="simulated" compact />}
    >
      {!hydrated ? (
        <div className="space-y-3" role="status" aria-label={t("common.loading")}>
          <div className="h-12 animate-pulse rounded-xl bg-surface-3/70" />
          <div className="h-12 animate-pulse rounded-xl bg-surface-3/70" />
          <div className="h-12 animate-pulse rounded-xl bg-surface-3/70" />
        </div>
      ) : dataMode === "live" ? (
        <div className="flex h-full min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface-2/40 px-5 py-6 text-center">
          <span className="mb-3 flex size-10 items-center justify-center rounded-2xl bg-surface-3 text-muted">
            <FlaskConical aria-hidden="true" className="size-4" />
          </span>
          <p className="text-sm font-semibold text-ink">{t("dash.travelLiveTitle")}</p>
          <p className="mt-1 max-w-[34ch] text-[12px] leading-relaxed text-muted">
            {t("dash.travelLiveBody")}
          </p>
          <Button size="sm" className="mt-4" onClick={() => setDataMode("demo")}>
            {t("mode.useDemo")}
          </Button>
        </div>
      ) : (
        <>
          <ul className="space-y-3.5">
            {options.map((option) => (
              <li key={option.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="flex shrink-0 items-center gap-1" aria-hidden="true">
                      {option.modes.slice(0, 3).map((mode) => (
                        <span
                          key={mode}
                          className="size-2 rounded-full"
                          style={{ backgroundColor: MODE_COLORS[mode] }}
                        />
                      ))}
                    </span>
                    <span className="truncate text-[13px] font-medium text-ink">{option.label}</span>
                  </span>
                  <span className="shrink-0 text-[13px] font-semibold text-ink tabular">
                    {formatNumber(option.durationMinutes, language)} min
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
                    <span
                      className="block h-full rounded-full bg-accent"
                      style={{ width: `${Math.max(8, (option.durationMinutes / maxDuration) * 100)}%` }}
                    />
                  </div>
                  <span className="w-24 shrink-0 text-right text-[11px] text-muted tabular">
                    {option.fareBdt === 0 ? t("journeys.free") : formatCurrencyBdt(option.fareBdt, language)}
                    {option.transfers > 0 ? ` · ${t("dash.transfers", { count: option.transfers })}` : ""}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-start gap-1.5 border-t border-line pt-3 text-[11px] leading-relaxed text-faint">
            <Clock3 aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            {t("dash.travelNote", { count: compact ? 3 : options.length })}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <Pill>
              <Gauge aria-hidden="true" className="size-3" />
              {t("dash.travelPill")}
            </Pill>
            <Link href={`/journeys?${query}`} className={buttonClasses("outline", "sm")}>
              {t("explore.planJourney")}
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        </>
      )}
    </Panel>
  );
}
