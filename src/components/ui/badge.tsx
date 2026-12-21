"use client";

import type { ReactNode } from "react";
import {
  CalendarClock,
  Calculator,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CloudOff,
  FlaskConical,
  History,
  Radio,
  TriangleAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/i18n/useTranslation";
import type { DataStatus, Severity, TrafficSeverity } from "@/types/domain";

const statusStyle: Record<DataStatus, { className: string; icon: typeof Radio }> = {
  live: { className: "border-teal/30 bg-teal-soft text-teal", icon: Radio },
  delayed: { className: "border-warn/30 bg-warn-soft text-warn", icon: History },
  scheduled: { className: "border-info/30 bg-info-soft text-info", icon: CalendarClock },
  historical: { className: "border-line-strong bg-surface-2 text-muted", icon: History },
  estimated: { className: "border-info/30 bg-info-soft text-info", icon: Calculator },
  simulated: { className: "border-accent/35 bg-accent-soft text-accent", icon: FlaskConical },
  unavailable: { className: "border-line-strong bg-surface-2 text-muted", icon: CloudOff },
};

export function DataStatusBadge({
  status,
  className,
  compact = false,
  showIcon = true,
}: {
  status: DataStatus;
  className?: string;
  compact?: boolean;
  showIcon?: boolean;
}) {
  const { t } = useTranslation();
  const style = statusStyle[status];
  const Icon = style.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium leading-none whitespace-nowrap",
        compact ? "px-2 py-1 text-[10px]" : "px-2.5 py-1.5 text-[11px]",
        style.className,
        className,
      )}
      data-status={status}
    >
      {showIcon && (
        <Icon
          aria-hidden="true"
          className={cn(compact ? "size-3" : "size-3.5", status === "live" && "pulse-dot rounded-full")}
        />
      )}
      {t(`status.${status}`)}
    </span>
  );
}

const genericSeverityStyle: Record<Severity, { className: string; icon: typeof CircleCheck; label: string }> = {
  low: { className: "border-good/30 bg-good-soft text-good", icon: CircleCheck, label: "Low" },
  moderate: { className: "border-warn/30 bg-warn-soft text-warn", icon: CircleDashed, label: "Moderate" },
  high: { className: "border-danger/30 bg-danger-soft text-danger", icon: TriangleAlert, label: "High" },
  critical: { className: "border-danger/70 bg-surface text-danger", icon: CircleAlert, label: "Critical" },
};

const trafficSeverityStyle: Record<TrafficSeverity, { className: string; icon: typeof CircleCheck; label: string }> = {
  low: { className: "border-good/30 bg-good-soft text-good", icon: CircleCheck, label: "Flowing" },
  moderate: { className: "border-warn/30 bg-warn-soft text-warn", icon: CircleDashed, label: "Moderate" },
  heavy: { className: "border-danger/30 bg-danger-soft text-danger", icon: TriangleAlert, label: "Heavy" },
  severe: { className: "border-danger/70 bg-surface text-danger", icon: CircleAlert, label: "Severe" },
};

export function SeverityBadge({
  severity,
  kind = "generic",
  className,
}: {
  severity: Severity | TrafficSeverity;
  kind?: "generic" | "traffic";
  className?: string;
}) {
  const map = kind === "traffic" ? trafficSeverityStyle : genericSeverityStyle;
  const style = map[severity as keyof typeof map] ?? genericSeverityStyle.moderate;
  const Icon = style.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none whitespace-nowrap",
        style.className,
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {style.label}
    </span>
  );
}

export function Pill({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "teal" | "danger" | "info";
  className?: string;
}) {
  const tones = {
    neutral: "border-line bg-surface-2 text-muted",
    accent: "border-accent/30 bg-accent-soft text-accent",
    teal: "border-teal/30 bg-teal-soft text-teal",
    danger: "border-danger/30 bg-danger-soft text-danger",
    info: "border-info/30 bg-info-soft text-info",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
