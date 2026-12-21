"use client";

import Link from "next/link";
import { ArrowUpRight, Wind } from "lucide-react";
import { DataStatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { ErrorState, LoadingBlock } from "@/components/ui/states";
import { useAirQuality } from "@/hooks/use-air-quality";
import { useTranslation } from "@/i18n/useTranslation";
import { aqiToneClasses, getAqiCategory } from "@/lib/air-quality";
import { formatNumber, formatTime } from "@/lib/format";

export function AirWidget() {
  const { t, language } = useTranslation();
  const { data, isLoading, isError, error, refetch } = useAirQuality();

  return (
    <Panel
      className="h-full"
      title={t("dash.airTitle")}
      description={
        data
          ? `${language === "bn" && data.station.nameBn ? data.station.nameBn : data.station.name} · ${
              data.station.area === data.station.name
                ? data.station.isDemo
                  ? t("env.demoStationShort")
                  : data.station.area
                : data.station.area
            }`
          : t("dash.airDesc")
      }
      action={
        data ? (
          <DataStatusBadge status={data.meta.status} compact />
        ) : null
      }
    >
      {isLoading && !data ? (
        <LoadingBlock rows={2} />
      ) : isError || !data ? (
        <ErrorState
          compact
          title={t("dash.airError")}
          description={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-[52px] leading-none font-semibold tracking-[-0.04em] text-ink tabular">
                  {data.current.usAqi !== null ? formatNumber(data.current.usAqi, language) : "—"}
                </span>
                <span className="text-xs font-medium text-muted">US AQI</span>
              </div>
              <div className="mt-2">
                {(() => {
                  const category = getAqiCategory(data.current.usAqi);
                  const tone = aqiToneClasses(category.tone);
                  return (
                    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-semibold ${tone.chip}`}>
                      <span className={`size-2 rounded-full ${tone.bar}`} aria-hidden="true" />
                      {language === "bn" ? category.labelBn : category.label}
                    </span>
                  );
                })()}
              </div>
            </div>
            <span className="flex size-11 items-center justify-center rounded-2xl bg-danger-soft text-danger">
              <Wind aria-hidden="true" className="size-5" />
            </span>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-line bg-surface-2/50 px-3.5 py-3">
              <dt className="text-[11px] text-muted">PM2.5</dt>
              <dd className="mt-1 text-sm font-semibold text-ink tabular">
                {data.current.pm25 !== null
                  ? `${formatNumber(data.current.pm25, language, { maximumFractionDigits: 1 })} µg/m³`
                  : "—"}
              </dd>
            </div>
            <div className="rounded-2xl border border-line bg-surface-2/50 px-3.5 py-3">
              <dt className="text-[11px] text-muted">PM10</dt>
              <dd className="mt-1 text-sm font-semibold text-ink tabular">
                {data.current.pm10 !== null
                  ? `${formatNumber(data.current.pm10, language, { maximumFractionDigits: 1 })} µg/m³`
                  : "—"}
              </dd>
            </div>
          </dl>

          <p className="mt-3 text-[11px] leading-relaxed text-faint">
            {data.current.usAqi !== null && data.current.pm25 !== null
              ? language === "bn"
                ? getAqiCategory(data.current.usAqi).guidanceBn
                : getAqiCategory(data.current.usAqi).guidance
              : t("dash.airNoGuidance")}
          </p>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
            <span className="text-[11px] text-faint">
              {t("status.observed")} {formatTime(data.observedAt ?? data.retrievedAt, language)}
            </span>
            <Link href="/environment" className={buttonClasses("ghost", "sm")}>
              {t("dash.openAir")}
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        </>
      )}
    </Panel>
  );
}
