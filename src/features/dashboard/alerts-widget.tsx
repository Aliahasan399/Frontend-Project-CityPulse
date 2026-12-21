"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BellOff, Siren } from "lucide-react";
import { Pill, SeverityBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/states";
import { getDemoAlerts } from "@/data/demo/alerts";
import { useDismissedAlerts } from "@/hooks/use-local-data";
import { useIsHydrated } from "@/hooks/use-hydrated";
import { useTranslation } from "@/i18n/useTranslation";
import { formatRelativeTime } from "@/lib/format";
import { useAppStore } from "@/store/app-store";

export function AlertsWidget({ compact }: { compact: boolean }) {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const dismissed = useDismissedAlerts();
  const [now] = useState(() => new Date());
  const hydrated = useIsHydrated();

  const alerts = useMemo(() => {
    const dismissedIds = new Set(dismissed.map((item) => item.id));
    return getDemoAlerts(now)
      .filter((alert) => !dismissedIds.has(alert.id))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [dismissed, now]);

  return (
    <Panel
      className="h-full"
      title={t("dash.alertsTitle")}
      description={dataMode === "demo" ? t("dash.alertsDescDemo") : t("dash.alertsDescLive")}
      action={
        <Link href="/alerts" className={buttonClasses("ghost", "sm")}>
          {t("common.viewAll")}
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      }
    >
      {!hydrated ? (
        <div className="space-y-2.5" role="status" aria-label={t("common.loading")}>
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} className="h-12 w-full" />
          ))}
        </div>
      ) : dataMode === "live" ? (
        <div className="flex h-full min-h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface-2/40 px-5 py-7 text-center">
          <span className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-surface-3 text-muted">
            <BellOff aria-hidden="true" className="size-5" />
          </span>
          <p className="text-sm font-semibold text-ink">{t("dash.alertsLiveTitle")}</p>
          <p className="mt-1 max-w-[36ch] text-[12px] leading-relaxed text-muted">
            {t("dash.alertsLiveBody")}
          </p>
          <Link href="/alerts#local-reports-heading" className={buttonClasses("outline", "sm", "mt-4")}>
            {t("dash.alertsLiveLink")}
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-2 flex items-center justify-between">
            <Pill tone="accent">{t("dash.alertsCount", { count: alerts.length })}</Pill>
            <Link href="/alerts" className="text-[11px] text-muted hover:text-ink">
              {t("dash.alertsManage")}
            </Link>
          </div>
          {alerts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line px-4 py-8 text-center">
              <Siren aria-hidden="true" className="mx-auto mb-2 size-5 text-faint" />
              <p className="text-sm font-medium text-ink">{t("dash.alertsEmptyTitle")}</p>
              <p className="mt-1 text-xs text-muted">{t("dash.alertsEmptyBody")}</p>
            </div>
          ) : (
            <ul className="space-y-0.5">
              {alerts.slice(0, compact ? 3 : 5).map((alert) => (
                <li key={alert.id}>
                  <Link
                    href={`/alerts?alert=${alert.id}`}
                    className="group flex items-start gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface-2"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-1.5 size-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor:
                          alert.severity === "high" || alert.severity === "critical"
                            ? "var(--danger)"
                            : alert.severity === "moderate"
                              ? "var(--warn)"
                              : "var(--good)",
                      }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] leading-snug font-medium text-ink group-hover:text-accent">
                        {alert.title}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted">
                        <span>{alert.area}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeTime(alert.updatedAt, now, language)}</span>
                      </span>
                    </span>
                    <SeverityBadge severity={alert.severity} className="mt-0.5 hidden sm:inline-flex" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Panel>
  );
}
