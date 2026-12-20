"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BellRing,
  Database,
  Download,
  FlaskConical,
  Languages,
  Map as MapIcon,
  Monitor,
  Moon,
  Palette,
  Ruler,
  Settings2,
  Sun,
  Trash2,
  WifiOff,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataStatusBadge, Pill } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { Field, Select } from "@/components/ui/inputs";
import { Panel } from "@/components/ui/panel";
import { SegmentedControl } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { InlineNotice } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { cities, upcomingCities } from "@/data/cities";
import { clearAllLocalData, exportLocalData } from "@/hooks/use-local-data";
import { useTranslation } from "@/i18n/useTranslation";
import { downloadTextFile } from "@/lib/export";
import { useAppStore, type ThemePreference } from "@/store/app-store";
import { cn } from "@/lib/utils";
import type { Language } from "@/i18n/dictionaries";
import type { DistanceUnit, MapStyleId, TemperatureUnit } from "@/types/domain";

function SettingRow({
  title,
  description,
  children,
  stacked = false,
  icon,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  stacked?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "border-b border-line py-4 first:pt-0 last:border-b-0 last:pb-0",
        stacked ? "space-y-3" : "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
      )}
    >
      <div className="min-w-0 max-w-[62ch]">
        <p className="flex items-center gap-2 text-sm font-medium text-ink">
          {icon}
          {title}
        </p>
        {description ? <p className="mt-1 text-[13px] leading-relaxed text-muted">{description}</p> : null}
      </div>
      <div className={cn("shrink-0", stacked && "w-full")}>{children}</div>
    </div>
  );
}

export function SettingsExperience() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const theme = useAppStore((state) => state.theme);
  const language = useAppStore((state) => state.language);
  const distanceUnit = useAppStore((state) => state.distanceUnit);
  const temperatureUnit = useAppStore((state) => state.temperatureUnit);
  const mapStyle = useAppStore((state) => state.mapStyle);
  const reducedMotion = useAppStore((state) => state.reducedMotion);
  const lowData = useAppStore((state) => state.lowData);
  const dataMode = useAppStore((state) => state.dataMode);
  const defaultCityId = useAppStore((state) => state.defaultCityId);
  const setTheme = useAppStore((state) => state.setTheme);
  const setLanguage = useAppStore((state) => state.setLanguage);
  const setDistanceUnit = useAppStore((state) => state.setDistanceUnit);
  const setTemperatureUnit = useAppStore((state) => state.setTemperatureUnit);
  const setMapStyle = useAppStore((state) => state.setMapStyle);
  const setReducedMotion = useAppStore((state) => state.setReducedMotion);
  const setLowData = useAppStore((state) => state.setLowData);
  const setDataMode = useAppStore((state) => state.setDataMode);
  const resetDashboard = useAppStore((state) => state.resetDashboard);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleExport() {
    try {
      const payload = await exportLocalData();
      downloadTextFile({
        filename: "citypulse-local-data.json",
        content: `${JSON.stringify(payload, null, 2)}\n`,
        mimeType: "application/json",
      });
      toast(t("myCity.exportDone"), "success");
    } catch {
      toast(t("myCity.exportFailed"), "error");
    }
  }

  async function handleDeleteAll() {
    setDeleting(true);
    try {
      await clearAllLocalData();
      setDeleteOpen(false);
      toast(t("myCity.deletedAllToast"), "success");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        kicker={<><Settings2 aria-hidden="true" className="size-4" />{t("nav.settings")}</>}
        title={t("page.settings.title")}
        description={t("page.settings.description")}
        meta={<Pill>{t("page.settings.subtitle")}</Pill>}
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <Panel
            title={t("settings.appearanceTitle")}
            description={t("settings.appearanceDesc")}
            action={<Palette aria-hidden="true" className="size-4 text-muted" />}
          >
            <SettingRow title={t("settings.themeLabel")} description={t("settings.themeDesc")}>
              <SegmentedControl<ThemePreference>
                name="settings-theme"
                ariaLabel={t("settings.themeLabel")}
                value={theme}
                onChange={setTheme}
                options={[
                  { value: "dark", label: t("settings.themeDark"), icon: <Moon aria-hidden="true" className="size-3.5" /> },
                  { value: "light", label: t("settings.themeLight"), icon: <Sun aria-hidden="true" className="size-3.5" /> },
                  { value: "system", label: t("settings.themeSystem"), icon: <Monitor aria-hidden="true" className="size-3.5" /> },
                ]}
              />
            </SettingRow>
            <SettingRow
              title={t("settings.languageLabel")}
              description={t("settings.languageDesc")}
              icon={<Languages aria-hidden="true" className="size-4 text-muted" />}
            >
              <SegmentedControl<Language>
                name="settings-language"
                ariaLabel={t("settings.languageLabel")}
                value={language}
                onChange={setLanguage}
                options={[
                  { value: "en", label: "English" },
                  { value: "bn", label: "বাংলা" },
                ]}
              />
            </SettingRow>
            <SettingRow
              title={t("settings.reducedMotionLabel")}
              description={t("settings.reducedMotionDesc")}
            >
              <Switch
                checked={reducedMotion}
                onCheckedChange={setReducedMotion}
                ariaLabel={t("settings.reducedMotionLabel")}
              />
            </SettingRow>
            <SettingRow
              title={t("settings.lowDataLabel")}
              description={t("settings.lowDataDesc")}
            >
              <Switch
                checked={lowData}
                onCheckedChange={setLowData}
                ariaLabel={t("settings.lowDataLabel")}
              />
            </SettingRow>
          </Panel>

          <Panel
            title={t("settings.unitsTitle")}
            description={t("settings.unitsDesc")}
            action={<Ruler aria-hidden="true" className="size-4 text-muted" />}
          >
            <SettingRow title={t("settings.distanceLabel")} description={t("settings.distanceDesc")}>
              <SegmentedControl<DistanceUnit>
                name="settings-distance"
                ariaLabel={t("settings.distanceLabel")}
                value={distanceUnit}
                onChange={setDistanceUnit}
                options={[
                  { value: "km", label: "Kilometres (km)" },
                  { value: "mi", label: "Miles (mi)" },
                ]}
              />
            </SettingRow>
            <SettingRow title={t("settings.tempLabel")} description={t("settings.tempDesc")}>
              <SegmentedControl<TemperatureUnit>
                name="settings-temperature"
                ariaLabel={t("settings.tempLabel")}
                value={temperatureUnit}
                onChange={setTemperatureUnit}
                options={[
                  { value: "c", label: "Celsius (°C)" },
                  { value: "f", label: "Fahrenheit (°F)" },
                ]}
              />
            </SettingRow>
            <SettingRow title={t("settings.cityLabel")} description={t("settings.cityDesc")}>
              <Field label={t("settings.cityAria")} htmlFor="settings-city" className="[&>label]:sr-only">
                <Select
                  id="settings-city"
                  value={defaultCityId}
                  onChange={() => undefined}
                  aria-label={t("settings.cityAria")}
                >
                  <option value="dhaka">{cities.dhaka.name} — {cities.dhaka.country}</option>
                  {upcomingCities.map((city) => (
                    <option key={city.id} value={city.id} disabled>
                      {city.name} — {t("shell.comingSoon")}
                    </option>
                  ))}
                </Select>
              </Field>
            </SettingRow>
            <p className="pt-3 text-[11px] leading-relaxed text-faint">{t("settings.cityNote")}</p>
          </Panel>

          <Panel
            title={t("settings.dataTitle")}
            description={t("settings.dataDesc")}
            action={<Database aria-hidden="true" className="size-4 text-muted" />}
          >
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => void handleExport()} icon={<Download aria-hidden="true" className="size-3.5" />}>
                {t("myCity.exportData")}
              </Button>
              <Link href="/my-city" className={buttonClasses("outline", "sm")}>
                {t("settings.openMyCity")}
              </Link>
              <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)} icon={<Trash2 aria-hidden="true" className="size-3.5" />}>
                {t("myCity.deleteAll")}
              </Button>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-faint">{t("settings.dataNote")}</p>
          </Panel>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <Panel
            title={t("settings.modeTitle")}
            description={t("settings.modeDesc")}
            action={<DataStatusBadge status={dataMode === "demo" ? "simulated" : "live"} compact />}
          >
            <SegmentedControl<"live" | "demo">
              name="settings-mode"
              ariaLabel={t("mode.label")}
              value={dataMode}
              onChange={setDataMode}
              className="flex w-full"
              options={[
                { value: "live", label: t("mode.live"), icon: <MapIcon aria-hidden="true" className="size-3.5" /> },
                { value: "demo", label: t("mode.demo"), icon: <FlaskConical aria-hidden="true" className="size-3.5" /> },
              ]}
            />
            <p className="mt-3 text-[12px] leading-relaxed text-muted">
              {dataMode === "demo" ? t("mode.demoBanner") : t("mode.liveBanner")}
            </p>
            <Link href="/sources" className={buttonClasses("outline", "sm", "mt-3")}>
              {t("nav.sources")}
            </Link>
          </Panel>

          <Panel
            title={t("settings.mapTitle")}
            description={t("settings.mapDesc")}
            action={<MapIcon aria-hidden="true" className="size-4 text-muted" />}
          >
            <SettingRow title={t("settings.mapStyleLabel")} description={t("settings.mapStyleDesc")} stacked>
              <SegmentedControl<MapStyleId>
                name="settings-map-style"
                ariaLabel={t("settings.mapStyleLabel")}
                value={mapStyle}
                onChange={setMapStyle}
                className="flex w-full"
                options={[
                  { value: "liberty", label: t("explore.styleLiberty") },
                  { value: "dark", label: t("explore.styleDark") },
                  { value: "voyager", label: t("explore.styleVoyager") },
                ]}
              />
            </SettingRow>
            <SettingRow
              title={t("settings.dashboardLabel")}
              description={t("settings.dashboardDesc")}
            >
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  resetDashboard();
                  toast(t("settings.dashboardResetToast"), "success");
                }}
              >
                {t("common.reset")}
              </Button>
            </SettingRow>
            <p className="pt-3 text-[11px] leading-relaxed text-faint">
              {t("settings.layersNote")}{" "}
              <Link href="/explore" className="font-medium text-accent hover:underline">
                {t("nav.explore")}
              </Link>
            </p>
          </Panel>

          <Panel
            title={t("settings.notifyTitle")}
            description={t("settings.notifyDesc")}
            action={<BellRing aria-hidden="true" className="size-4 text-muted" />}
          >
            <InlineNotice tone="neutral" className="text-[12px]">
              {t("settings.notifyBody")}
            </InlineNotice>
          </Panel>

          <Panel
            title={t("settings.offlineTitle")}
            description={t("settings.offlineDesc")}
            action={<WifiOff aria-hidden="true" className="size-4 text-muted" />}
          >
            <p className="text-[13px] leading-relaxed text-muted">{t("settings.offlineBody")}</p>
          </Panel>
        </div>
      </div>

      <Modal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t("myCity.deleteTitle")}
        description={t("myCity.deleteDesc")}
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-danger/25 bg-danger-soft/60 px-4 py-3 text-[13px] leading-relaxed text-ink">
            {t("myCity.deleteWarning")}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              variant="danger"
              isLoading={deleting}
              onClick={() => void handleDeleteAll()}
              icon={<Trash2 aria-hidden="true" className="size-4" />}
            >
              {t("myCity.deleteConfirm")}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
