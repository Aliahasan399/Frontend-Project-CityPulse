"use client";

import type { ReactNode } from "react";
import {
  AlertTriangle,
  CloudOff,
  Inbox,
  Info,
  RefreshCw,
  TriangleAlert,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/i18n/useTranslation";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-xl bg-surface-3/70", className)}
    />
  );
}

export function LoadingBlock({
  label,
  rows = 3,
  className,
}: {
  label?: string;
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-3", className)} role="status" aria-live="polite">
      <span className="sr-only">{label ?? "Loading"}</span>
      <Skeleton className="h-6 w-1/3" />
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} className={cn("h-14 w-full", index === rows - 1 && "w-2/3")} />
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface-2/40 px-5 py-8 text-center",
        className,
      )}
    >
      <div className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-surface-3 text-muted">
        {icon ?? <Inbox aria-hidden="true" className="size-5" />}
      </div>
      <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-[48ch] text-sm leading-relaxed text-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel,
  className,
  compact = false,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start gap-3 rounded-2xl border border-danger/25 bg-danger-soft/60 text-left",
        compact ? "p-4" : "p-5",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-danger/15 text-danger">
          <AlertTriangle aria-hidden="true" className="size-4" />
        </span>
        <div>
          <p className="text-sm font-semibold text-ink">{title ?? t("error.title")}</p>
          <p className="mt-1 max-w-[58ch] text-[13px] leading-relaxed text-muted">
            {description ?? t("error.description")}
          </p>
        </div>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry} icon={<RefreshCw aria-hidden="true" className="size-3.5" />}>
          {retryLabel ?? t("common.retry")}
        </Button>
      ) : null}
    </div>
  );
}

export function InlineNotice({
  tone = "info",
  title,
  children,
  icon,
  className,
  action,
}: {
  tone?: "info" | "warn" | "danger" | "good" | "neutral";
  title?: string;
  children?: ReactNode;
  icon?: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  const tones = {
    info: "border-info/25 bg-info-soft/60 text-info",
    warn: "border-warn/25 bg-warn-soft/60 text-warn",
    danger: "border-danger/25 bg-danger-soft/60 text-danger",
    good: "border-good/25 bg-good-soft/60 text-good",
    neutral: "border-line bg-surface-2/60 text-muted",
  } as const;
  const defaultIcons = {
    info: <Info aria-hidden="true" className="size-4" />,
    warn: <TriangleAlert aria-hidden="true" className="size-4" />,
    danger: <AlertTriangle aria-hidden="true" className="size-4" />,
    good: <Info aria-hidden="true" className="size-4" />,
    neutral: <Info aria-hidden="true" className="size-4" />,
  } as const;
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl border px-4 py-3", tones[tone], className)}>
      <span className="mt-0.5 shrink-0">{icon ?? defaultIcons[tone]}</span>
      <div className="min-w-0 flex-1 text-[13px] leading-relaxed">
        {title ? <p className="font-semibold text-ink">{title}</p> : null}
        {children ? <div className={cn("text-muted", title && "mt-0.5")}>{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function OfflineBanner() {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-center gap-2 border-b border-warn/25 bg-warn-soft px-4 py-2 text-[13px] text-ink">
      <WifiOff aria-hidden="true" className="size-4 text-warn" />
      <span className="font-medium">{t("offline.label")}</span>
      <span className="hidden text-muted sm:inline">{t("offline.detail")}</span>
    </div>
  );
}

export function UnavailablePanel({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface-2/40 px-5 py-10 text-center">
      <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-surface-3 text-muted">
        {icon ?? <CloudOff aria-hidden="true" className="size-5" />}
      </div>
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-[54ch] text-sm leading-relaxed text-muted">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
