"use client";

import { FlaskConical, Info, Radio } from "lucide-react";
import { SegmentedControl } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";
import type { DataMode } from "@/types/domain";

export function DataModeSwitch({
  size = "sm",
  className,
}: {
  size?: "sm" | "md";
  className?: string;
}) {
  const { t } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const setDataMode = useAppStore((state) => state.setDataMode);
  const { toast } = useToast();

  function handleChange(next: DataMode) {
    if (next === dataMode) return;
    setDataMode(next);
    toast(next === "live" ? t("mode.liveBanner") : t("mode.demoBanner"), next === "live" ? "info" : "info");
  }

  return (
    <SegmentedControl<DataMode>
      name="data-mode"
      ariaLabel={t("mode.label")}
      value={dataMode}
      onChange={handleChange}
      size={size}
      className={className}
      options={[
        {
          value: "live",
          label: t("mode.liveShort"),
          icon: <Radio aria-hidden="true" className="size-3.5" />,
          title: t("mode.liveTip"),
        },
        {
          value: "demo",
          label: t("mode.demoShort"),
          icon: <FlaskConical aria-hidden="true" className="size-3.5" />,
          title: t("mode.demoTip"),
        },
      ]}
    />
  );
}

export function DataModeBanner() {
  const { t } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const setDataMode = useAppStore((state) => state.setDataMode);
  const isDemo = dataMode === "demo";

  return (
    <div
      className={cn(
        "flex min-h-9 items-center gap-2 border-b px-3 py-1.5 text-[12px] leading-snug sm:px-5 lg:px-8",
        isDemo
          ? "border-accent/20 bg-accent-soft text-ink"
          : "border-teal/20 bg-teal-soft text-ink",
      )}
      role="status"
    >
      {isDemo ? (
        <FlaskConical aria-hidden="true" className="size-4 shrink-0 text-accent" />
      ) : (
        <Info aria-hidden="true" className="size-4 shrink-0 text-teal" />
      )}
      <p className="min-w-0 flex-1">
        <span className="hidden md:inline">{isDemo ? t("mode.demoBanner") : t("mode.liveBanner")}</span>
        <span className="md:hidden">
          {isDemo ? t("mode.demoShort") + " — " + t("status.simulated") : t("mode.liveShort") + " — " + t("page.weather.title") + " + " + t("nav.environment")}
        </span>
      </p>
      <button
        type="button"
        onClick={() => setDataMode(isDemo ? "live" : "demo")}
        className={cn(
          "shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors",
          isDemo
            ? "border-accent/35 bg-surface/70 text-ink hover:bg-surface"
            : "border-teal/35 bg-surface/70 text-ink hover:bg-surface",
        )}
      >
        {isDemo ? t("mode.useLive") : t("mode.useDemo")}
      </button>
    </div>
  );
}
