"use client";

import { useMemo } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Bell, ChevronRight, Siren } from "lucide-react";
import Link from "next/link";
import { getActiveAlerts } from "@/data/demo/alerts";
import { useDismissedAlerts } from "@/hooks/use-local-data";
import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/app-store";
import { formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export function NotificationCenter() {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const dismissed = useDismissedAlerts();
  const dismissedIds = useMemo(() => new Set(dismissed.map((item) => item.id)), [dismissed]);
  const alerts = useMemo(() => {
    const now = new Date();
    return getActiveAlerts(dataMode, now)
      .filter((alert) => !dismissedIds.has(alert.id))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [dataMode, dismissedIds]);

  return (
    <PopoverPrimitive.Root>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          className="relative flex size-11 items-center justify-center rounded-xl border border-transparent text-muted transition-colors hover:border-line hover:bg-surface-2 hover:text-ink"
        >
          <span className="sr-only">
            {alerts.length > 0 ? `${t("shell.notifications")}: ` : t("shell.notifications")}
          </span>
          <Bell aria-hidden="true" className="size-[18px]" />
          {alerts.length > 0 ? (
            <span
              className={cn(
                "absolute top-2 right-2 flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold leading-4 text-accent-ink",
              )}
            >
              {alerts.length > 9 ? "9+" : alerts.length}
            </span>
          ) : null}
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="end"
          sideOffset={8}
          className="z-[60] w-[min(92vw,380px)] rounded-2xl border border-line-strong bg-surface p-2 text-ink shadow-[var(--shadow-2)]"
        >
          <div className="flex items-center justify-between px-2.5 pt-1.5 pb-2">
            <div>
              <p className="font-display text-base font-semibold">{t("shell.notifications")}</p>
              {alerts.length > 0 ? (
                <p className="text-[11px] text-muted">
                  {t("shell.notificationCount", { count: alerts.length })}
                </p>
              ) : null}
            </div>
            <Bell aria-hidden="true" className="size-4 text-faint" />
          </div>
          {alerts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line px-4 py-6 text-center">
              <Siren aria-hidden="true" className="mx-auto mb-2 size-5 text-faint" />
              <p className="text-sm text-muted">{t("shell.notificationsEmpty")}</p>
            </div>
          ) : (
            <ul className="space-y-0.5">
              {alerts.slice(0, 4).map((alert) => (
                <li key={alert.id}>
                  <Link
                    href={`/alerts?alert=${alert.id}`}
                    className="flex items-start gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-surface-2"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-1.5 size-2 shrink-0 rounded-full",
                        alert.severity === "critical" || alert.severity === "high"
                          ? "bg-danger"
                          : alert.severity === "moderate"
                            ? "bg-warn"
                            : "bg-good",
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] leading-snug font-medium text-ink">
                        {alert.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {alert.area} · {formatRelativeTime(alert.updatedAt, new Date(), language)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-1 border-t border-line pt-1">
            <Link
              href="/alerts"
              className="flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-medium text-accent transition-colors hover:bg-accent-soft"
            >
              {t("shell.notificationsViewAll")}
              <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
