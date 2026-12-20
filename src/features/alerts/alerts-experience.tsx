"use client";

import { useDeferredValue, useMemo, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Ban,
  Bookmark,
  BookmarkCheck,
  Building2,
  Bus,
  Car,
  CloudRain,
  Construction,
  ExternalLink,
  EyeOff,
  FlaskConical,
  Hammer,
  ImagePlus,
  MapPin,
  RotateCcw,
  Search,
  Siren,
  Trash2,
  Wind,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataStatusBadge, Pill, SeverityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/inputs";
import { Panel } from "@/components/ui/panel";
import { EmptyState, InlineNotice } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { ALERT_CATEGORIES, getDemoAlerts } from "@/data/demo/alerts";
import { GAZETTEER } from "@/data/gazetteer";
import {
  addLocalReport,
  deleteLocalReport,
  dismissAlert,
  restoreAlert,
  restoreAllAlerts,
  toggleFavorite,
  useDismissedAlerts,
  useFavorites,
  useLocalReports,
} from "@/hooks/use-local-data";
import { useTranslation } from "@/i18n/useTranslation";
import {
  formatCoordinates,
  formatDateTime,
  formatMeters,
  formatRelativeTime,
} from "@/lib/format";
import { useAppStore } from "@/store/app-store";
import { cn, safeExternalUrl } from "@/lib/utils";
import type { AlertCategory, CityAlert, LocalReport, Severity } from "@/types/domain";

const CATEGORY_META: Record<
  AlertCategory,
  { labelKey: `alertCat.${AlertCategory}`; icon: typeof Car; color: string }
> = {
  accident: { labelKey: "alertCat.accident", icon: Car, color: "#FF7B7B" },
  obstruction: { labelKey: "alertCat.obstruction", icon: Construction, color: "#F5B544" },
  construction: { labelKey: "alertCat.construction", icon: Hammer, color: "#FFA24C" },
  closure: { labelKey: "alertCat.closure", icon: Ban, color: "#EF6A6A" },
  transport: { labelKey: "alertCat.transport", icon: Bus, color: "#4CC9B5" },
  weather: { labelKey: "alertCat.weather", icon: CloudRain, color: "#77B9FF" },
  environment: { labelKey: "alertCat.environment", icon: Wind, color: "#8FD3C8" },
  "public-service": { labelKey: "alertCat.public-service", icon: Building2, color: "#C792EA" },
};

const SEVERITY_ORDER: Record<Severity, number> = {
  critical: 0,
  high: 1,
  moderate: 2,
  low: 3,
};

const REPORT_CATEGORIES = [
  "accident",
  "obstruction",
  "construction",
  "closure",
  "transport",
  "weather",
  "environment",
  "public-service",
] as const;

const reportSchema = z.object({
  category: z.enum(REPORT_CATEGORIES),
  description: z
    .string()
    .trim()
    .min(12, "Describe what happened in at least 12 characters.")
    .max(600, "Keep the description under 600 characters."),
  locationLabel: z
    .string()
    .trim()
    .min(2, "Add a landmark, road, or area.")
    .max(80, "Keep the location under 80 characters."),
  occurredAt: z.string().min(1, "Choose when this happened."),
});

type ReportFormValues = z.infer<typeof reportSchema>;

function CategoryGlyph({ category, className }: { category: AlertCategory; className?: string }) {
  const Icon = CATEGORY_META[category].icon;
  return <Icon aria-hidden="true" className={className} />;
}

function sortAlerts(
  alerts: CityAlert[],
  sort: "updated" | "started" | "severity",
): CityAlert[] {
  return [...alerts].sort((a, b) => {
    if (sort === "started") return b.startedAt.localeCompare(a.startedAt);
    if (sort === "severity") {
      const diff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
      return diff !== 0 ? diff : b.updatedAt.localeCompare(a.updatedAt);
    }
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function AlertsExperience({ initialAlertId }: { initialAlertId?: string }) {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const setDataMode = useAppStore((state) => state.setDataMode);
  const { toast } = useToast();
  const [now] = useState(() => new Date());
  const favorites = useFavorites("alert");
  const dismissed = useDismissedAlerts();
  const localReports = useLocalReports();

  const allAlerts = useMemo(() => (dataMode === "demo" ? getDemoAlerts(now) : []), [dataMode, now]);
  const favoriteSet = useMemo(() => new Set(favorites.map((item) => item.entityId)), [favorites]);
  const dismissedSet = useMemo(() => new Set(dismissed.map((item) => item.id)), [dismissed]);

  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [category, setCategory] = useState<"all" | AlertCategory>("all");
  const [area, setArea] = useState("all");
  const [sort, setSort] = useState<"updated" | "started" | "severity">("updated");
  const [savedOnly, setSavedOnly] = useState(false);
  const [showDismissed, setShowDismissed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(initialAlertId ?? null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const areas = useMemo(
    () => Array.from(new Set(allAlerts.map((alert) => alert.area))).sort(),
    [allAlerts],
  );

  const filtered = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase();
    const results = allAlerts.filter((alert) => {
      if (category !== "all" && alert.category !== category) return false;
      if (area !== "all" && alert.area !== area) return false;
      if (savedOnly && !favoriteSet.has(alert.id)) return false;
      const isDismissed = dismissedSet.has(alert.id);
      if (!showDismissed && isDismissed) return false;
      if (showDismissed && !isDismissed) return false;
      if (
        needle &&
        !`${alert.title} ${alert.summary} ${alert.area} ${alert.description}`.toLowerCase().includes(needle)
      ) {
        return false;
      }
      return true;
    });
    return sortAlerts(results, sort);
  }, [allAlerts, area, category, deferredQuery, dismissedSet, favoriteSet, savedOnly, showDismissed, sort]);

  const selectedAlert = allAlerts.find((alert) => alert.id === selectedId) ?? null;
  const listCount = allAlerts.filter((alert) => !dismissedSet.has(alert.id)).length;

  function isMobile(): boolean {
    return typeof window !== "undefined" && !window.matchMedia("(min-width: 1024px)").matches;
  }

  function handleSelectAlert(id: string) {
    setSelectedId(id);
    if (isMobile()) setSheetOpen(true);
  }

  async function handleToggleFavorite(alert: CityAlert) {
    const added = await toggleFavorite("alert", alert.id);
    toast(added ? t("alerts.savedToast") : t("alerts.removedSavedToast"), "success");
  }

  async function handleDismiss(id: string) {
    await dismissAlert(id);
    if (selectedId === id) {
      setSelectedId(null);
      setSheetOpen(false);
    }
    toast(t("alerts.dismissedToast"), "success");
  }

  async function handleRestore(id: string) {
    await restoreAlert(id);
    toast(t("alerts.restoredToast"), "success");
  }

  async function handleRestoreAll() {
    await restoreAllAlerts();
    setShowDismissed(false);
    toast(t("alerts.restoredToast"), "success");
  }

  return (
    <>
      <PageHeader
        kicker={<><Siren aria-hidden="true" className="size-4" />{t("nav.alerts")}</>}
        title={t("page.alerts.title")}
        description={t("page.alerts.description")}
        meta={
          <>
            <DataStatusBadge status={dataMode === "demo" ? "simulated" : "unavailable"} />
            {dataMode === "demo" ? (
              <Pill>{t("alerts.activeCount", { count: listCount })}</Pill>
            ) : (
              <Pill>{t("alerts.liveUnavailablePill")}</Pill>
            )}
            {dismissed.length > 0 ? <Pill>{t("alerts.dismissedCount", { count: dismissed.length })}</Pill> : null}
          </>
        }
        actions={
          dismissed.length > 0 ? (
            <Button variant="outline" size="sm" onClick={() => void handleRestoreAll()} icon={<RotateCcw aria-hidden="true" className="size-3.5" />}>
              {t("alerts.restoreAll")}
            </Button>
          ) : undefined
        }
      />

      <div className="space-y-6">
        {dataMode === "live" ? (
          <Panel>
            <InlineNotice tone="warn" icon={<FlaskConical aria-hidden="true" className="size-4" />} title={t("alerts.liveUnavailableTitle")}>
              {t("alerts.liveUnavailableBody")}
            </InlineNotice>
            <div className="mt-4">
              <Button onClick={() => setDataMode("demo")}>{t("mode.useDemo")}</Button>
            </div>
          </Panel>
        ) : (
          <>
            <InlineNotice tone="warn" icon={<FlaskConical aria-hidden="true" className="size-4" />} title={t("alerts.demoNoticeTitle")}>
              {t("alerts.demoNoticeBody")}
            </InlineNotice>

            <div className="grid gap-4 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <Panel bodyClassName="p-4 sm:p-4">
                  <div className="grid gap-2.5 md:grid-cols-[minmax(0,1fr)_170px]">
                    <div className="relative">
                      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                      <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder={t("alerts.searchPlaceholder")}
                        aria-label={t("alerts.searchLabel")}
                        className="h-10 w-full rounded-xl border border-line bg-surface-2 pr-3 pl-9 text-[13px] text-ink placeholder:text-faint focus:border-accent focus:outline-none"
                      />
                    </div>
                    <Select
                      aria-label={t("alerts.sortLabel")}
                      value={sort}
                      onChange={(event) => setSort(event.target.value as typeof sort)}
                      className="h-10"
                    >
                      <option value="updated">{t("alerts.sort.updated")}</option>
                      <option value="started">{t("alerts.sort.started")}</option>
                      <option value="severity">{t("alerts.sort.severity")}</option>
                    </Select>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Select
                      aria-label={t("alerts.categoryLabel")}
                      value={category}
                      onChange={(event) => setCategory(event.target.value as typeof category)}
                      className="h-9 w-auto min-w-36 text-xs"
                    >
                      <option value="all">{t("alerts.allCategories")}</option>
                      {ALERT_CATEGORIES.map((item) => (
                        <option key={item} value={item}>
                          {t(CATEGORY_META[item].labelKey)}
                        </option>
                      ))}
                    </Select>
                    <Select
                      aria-label={t("alerts.areaLabel")}
                      value={area}
                      onChange={(event) => setArea(event.target.value)}
                      className="h-9 w-auto min-w-32 text-xs"
                    >
                      <option value="all">{t("alerts.allAreas")}</option>
                      {areas.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </Select>
                    <button
                      type="button"
                      aria-pressed={savedOnly}
                      onClick={() => {
                        setSavedOnly((value) => !value);
                        setShowDismissed(false);
                      }}
                      className={cn(
                        "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors",
                        savedOnly ? "border-accent/50 bg-accent-soft text-ink" : "border-line bg-surface-2 text-muted hover:text-ink",
                      )}
                    >
                      <Bookmark aria-hidden="true" className="size-3.5" />
                      {t("alerts.savedFilter")}
                    </button>
                    {dismissed.length > 0 ? (
                      <button
                        type="button"
                        aria-pressed={showDismissed}
                        onClick={() => {
                          setShowDismissed((value) => !value);
                          setSavedOnly(false);
                        }}
                        className={cn(
                          "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors",
                          showDismissed ? "border-accent/50 bg-accent-soft text-ink" : "border-line bg-surface-2 text-muted hover:text-ink",
                        )}
                      >
                        <EyeOff aria-hidden="true" className="size-3.5" />
                        {t("alerts.showDismissed", { count: dismissed.length })}
                      </button>
                    ) : null}
                  </div>
                </Panel>

                {filtered.length === 0 ? (
                  <Panel>
                    <EmptyState
                      icon={<Siren aria-hidden="true" className="size-5" />}
                      title={showDismissed ? t("alerts.noDismissedTitle") : savedOnly ? t("alerts.noSavedTitle") : t("alerts.noMatchTitle")}
                      description={showDismissed ? t("alerts.noDismissedBody") : t("alerts.noMatchBody")}
                      action={
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setQuery("");
                            setCategory("all");
                            setArea("all");
                            setSavedOnly(false);
                            setShowDismissed(false);
                          }}
                        >
                          {t("alerts.clearFilters")}
                        </Button>
                      }
                    />
                  </Panel>
                ) : (
                  <ul className="space-y-2.5">
                    {filtered.map((alert) => {
                      const favorite = favoriteSet.has(alert.id);
                      const isDismissed = dismissedSet.has(alert.id);
                      const selected = alert.id === selectedId;
                      return (
                        <li key={alert.id}>
                          <article
                            className={cn(
                              "panel p-4 transition-colors sm:p-5",
                              selected && "border-accent/50",
                              isDismissed && "opacity-75",
                            )}
                          >
                            <div className="flex items-start gap-3">
                              <span
                                className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl bg-surface-2"
                                style={{ color: CATEGORY_META[alert.category].color }}
                              >
                                <CategoryGlyph category={alert.category} className="size-[18px]" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <SeverityBadge severity={alert.severity} />
                                  <Pill>{t(CATEGORY_META[alert.category].labelKey)}</Pill>
                                  {isDismissed ? <Pill tone="accent">{t("alerts.dismissedPill")}</Pill> : null}
                                </div>
                                <h2 className="mt-2 font-display text-[17px] leading-snug font-semibold text-ink">
                                  {alert.title}
                                </h2>
                                <p className="mt-1 text-[13px] leading-relaxed text-muted">{alert.summary}</p>
                                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-faint">
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin aria-hidden="true" className="size-3" />
                                    {alert.area}
                                  </span>
                                  <span>
                                    {t("alerts.updatedAgo", { time: formatRelativeTime(alert.updatedAt, now, language) })}
                                  </span>
                                  <span>{t("status.demoData")}</span>
                                </div>
                              </div>
                            </div>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleToggleFavorite(alert)}
                                  aria-pressed={favorite}
                                  aria-label={favorite ? t("alerts.removeSaved", { title: alert.title }) : t("alerts.saveAlert", { title: alert.title })}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                                >
                                  {favorite ? (
                                    <BookmarkCheck aria-hidden="true" className="size-4 text-accent" />
                                  ) : (
                                    <Bookmark aria-hidden="true" className="size-4" />
                                  )}
                                  {favorite ? t("common.saved") : t("common.save")}
                                </button>
                                {isDismissed ? (
                                  <button
                                    type="button"
                                    onClick={() => void handleRestore(alert.id)}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                                  >
                                    <RotateCcw aria-hidden="true" className="size-3.5" />
                                    {t("alerts.restore")}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => void handleDismiss(alert.id)}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                                  >
                                    <EyeOff aria-hidden="true" className="size-3.5" />
                                    {t("alerts.dismiss")}
                                  </button>
                                )}
                              </div>
                              <Button variant="outline" size="sm" onClick={() => handleSelectAlert(alert.id)}>
                                {t("common.viewDetails")}
                              </Button>
                            </div>
                          </article>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <aside className="hidden lg:col-span-5 lg:block">
                <div className="panel sticky top-24 p-5">
                  <AlertDetail
                    alert={selectedAlert}
                    favorite={selectedAlert ? favoriteSet.has(selectedAlert.id) : false}
                    dismissed={selectedAlert ? dismissedSet.has(selectedAlert.id) : false}
                    now={now}
                    onClose={() => setSelectedId(null)}
                    onToggleFavorite={handleToggleAlertFavorite}
                    onDismiss={(id) => void handleDismiss(id)}
                    onRestore={(id) => void handleRestore(id)}
                  />
                </div>
              </aside>
            </div>
          </>
        )}

        <section aria-labelledby="local-reports-heading" className="space-y-4">
          <div>
            <h2 id="local-reports-heading" className="font-display text-2xl font-semibold tracking-[-0.025em] text-ink">
              {t("alerts.localTitle")}
            </h2>
            <p className="mt-1 max-w-[72ch] text-sm leading-relaxed text-muted">{t("alerts.localDesc")}</p>
          </div>
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <LocalReportForm />
            </div>
            <div className="lg:col-span-6">
              <LocalReportsList reports={localReports} />
            </div>
          </div>
        </section>

        <Sheet
          open={sheetOpen && Boolean(selectedAlert)}
          onOpenChange={setSheetOpen}
          title={t("alerts.detailTitle")}
          side="bottom"
          hideHeader
        >
          <div className="p-5 pb-8">
            <AlertDetail
              alert={selectedAlert}
              favorite={selectedAlert ? favoriteSet.has(selectedAlert.id) : false}
              dismissed={selectedAlert ? dismissedSet.has(selectedAlert.id) : false}
              now={now}
              onClose={() => setSheetOpen(false)}
              onToggleFavorite={handleToggleAlertFavorite}
              onDismiss={(id) => void handleDismiss(id)}
              onRestore={(id) => void handleRestore(id)}
            />
          </div>
        </Sheet>
      </div>
    </>
  );

  async function handleToggleAlertFavorite(alert: CityAlert) {
    await handleToggleFavorite(alert);
  }
}

function AlertDetail({
  alert,
  favorite,
  dismissed,
  now,
  onClose,
  onToggleFavorite,
  onDismiss,
  onRestore,
}: {
  alert: CityAlert | null;
  favorite: boolean;
  dismissed: boolean;
  now: Date;
  onClose: () => void;
  onToggleFavorite: (alert: CityAlert) => void;
  onDismiss: (id: string) => void;
  onRestore: (id: string) => void;
}) {
  const { t, language } = useTranslation();
  if (!alert) {
    return (
      <div className="rounded-2xl border border-dashed border-line-strong bg-surface-2/40 px-4 py-8 text-center">
        <span className="mx-auto mb-2 flex size-10 items-center justify-center rounded-2xl bg-surface-3 text-muted">
          <Siren aria-hidden="true" className="size-4" />
        </span>
        <p className="text-sm font-semibold text-ink">{t("alerts.noSelectionTitle")}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">{t("alerts.noSelectionBody")}</p>
      </div>
    );
  }
  const sourceUrl = safeExternalUrl(alert.sourceUrl);
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex flex-wrap gap-1.5">
            <SeverityBadge severity={alert.severity} />
            <Pill>{t(CATEGORY_META[alert.category].labelKey)}</Pill>
            <Pill tone="accent">{t("status.simulated")}</Pill>
          </div>
          <h3 className="font-display text-xl leading-snug font-semibold text-ink">{alert.title}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("alerts.closeDetail")}
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">{alert.summary}</p>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">{alert.description}</p>

      <dl className="mt-4 text-[13px]">
        {[
          [t("alerts.areaLabel"), alert.area],
          [t("alerts.startedLabel"), formatDateTime(alert.startedAt, language)],
          [t("alerts.updatedLabel"), formatDateTime(alert.updatedAt, language)],
          ...(alert.affectedRadiusM ? [[t("alerts.affectedArea"), formatMeters(alert.affectedRadiusM, language)] as [string, string]] : []),
          ...(alert.coordinates ? [[t("explore.coordinates"), formatCoordinates(alert.coordinates)] as [string, string]] : []),
          [t("alerts.sourceLabel"), alert.sourceLabel],
        ].map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 border-b border-line py-2 last:border-b-0">
            <dt className="shrink-0 text-xs text-muted">{label}</dt>
            <dd className="text-right font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          variant={favorite ? "secondary" : "outline"}
          size="sm"
          onClick={() => onToggleFavorite(alert)}
          icon={favorite ? <BookmarkCheck aria-hidden="true" className="size-4" /> : <Bookmark aria-hidden="true" className="size-4" />}
        >
          {favorite ? t("common.saved") : t("common.save")}
        </Button>
        {dismissed ? (
          <Button variant="outline" size="sm" onClick={() => onRestore(alert.id)} icon={<RotateCcw aria-hidden="true" className="size-3.5" />}>
            {t("alerts.restore")}
          </Button>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => onDismiss(alert.id)} icon={<EyeOff aria-hidden="true" className="size-3.5" />}>
            {t("alerts.dismiss")}
          </Button>
        )}
        {alert.coordinates ? (
          <Link
            href={`/explore?lat=${alert.coordinates[1]}&lng=${alert.coordinates[0]}&label=${encodeURIComponent(alert.title)}&area=${encodeURIComponent(alert.area)}&kind=reference`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-accent hover:bg-accent-soft"
          >
            <MapPin aria-hidden="true" className="size-3.5" />
            {t("alerts.openOnMap")}
          </Link>
        ) : null}
        {sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-muted hover:bg-surface-2 hover:text-ink"
          >
            <ExternalLink aria-hidden="true" className="size-3.5" />
            {t("alerts.sourceLink")}
          </a>
        ) : null}
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-faint">
        {t("alerts.updatedAgo", { time: formatRelativeTime(alert.updatedAt, now, language) })} ·{" "}
        {t("alerts.demoSourceNote")}
      </p>
    </div>
  );
}

function LocalReportForm() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReportFormValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      category: "obstruction",
      description: "",
      locationLabel: "",
      occurredAt: "",
    },
  });

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setPhotoError(null);
    if (!file) {
      setPhotoDataUrl(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setPhotoError(t("alerts.photoTypeError"));
      return;
    }
    if (file.size > 1_500_000) {
      setPhotoError(t("alerts.photoSizeError"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setPhotoDataUrl(reader.result);
    };
    reader.onerror = () => setPhotoError(t("alerts.photoReadError"));
    reader.readAsDataURL(file);
  }

  async function onSubmit(values: ReportFormValues) {
    const matchedPlace = GAZETTEER.find(
      (place) => place.name.toLowerCase() === values.locationLabel.trim().toLowerCase(),
    );
    const occurred = new Date(values.occurredAt);
    await addLocalReport({
      category: values.category,
      description: values.description.trim(),
      locationLabel: values.locationLabel.trim(),
      coordinates: matchedPlace?.coordinates ?? null,
      photoDataUrl,
      occurredAt: Number.isNaN(occurred.getTime()) ? new Date().toISOString() : occurred.toISOString(),
    });
    reset({ category: "obstruction", description: "", locationLabel: "", occurredAt: "" });
    setPhotoDataUrl(null);
    setPhotoError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    toast(t("alerts.reportSavedToast"), "success");
  }

  return (
    <Panel title={t("alerts.reportTitle")} description={t("alerts.reportDesc")}>
      <InlineNotice tone="warn" icon={<FlaskConical aria-hidden="true" className="size-4" />} className="mb-4">
        {t("alerts.reportPrivacy")}
      </InlineNotice>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit(onSubmit)(event);
        }}
        noValidate
        className="space-y-3.5"
      >
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label={t("alerts.reportCategory")} htmlFor="report-category" error={errors.category?.message}>
            <Select id="report-category" aria-invalid={errors.category ? true : undefined} {...register("category")}>
              {REPORT_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {t(CATEGORY_META[item].labelKey)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("alerts.reportWhen")} htmlFor="report-when" error={errors.occurredAt?.message}>
            <Input
              id="report-when"
              type="datetime-local"
              aria-invalid={errors.occurredAt ? true : undefined}
              {...register("occurredAt")}
            />
          </Field>
        </div>
        <Field
          label={t("alerts.reportLocation")}
          htmlFor="report-location"
          error={errors.locationLabel?.message}
          hint={t("alerts.reportLocationHint")}
        >
          <Input
            id="report-location"
            list="report-location-options"
            placeholder={t("alerts.reportLocationPlaceholder")}
            autoComplete="off"
            aria-invalid={errors.locationLabel ? true : undefined}
            {...register("locationLabel")}
          />
          <datalist id="report-location-options">
            {GAZETTEER.map((place) => (
              <option key={place.id} value={place.name} />
            ))}
          </datalist>
        </Field>
        <Field label={t("alerts.reportDescription")} htmlFor="report-description" error={errors.description?.message}>
          <Textarea
            id="report-description"
            placeholder={t("alerts.reportDescriptionPlaceholder")}
            aria-invalid={errors.description ? true : undefined}
            {...register("description")}
          />
        </Field>
        <div>
          <label htmlFor="report-photo" className="mb-1.5 block text-[13px] font-medium text-ink">
            {t("alerts.reportPhoto")} <span className="font-normal text-faint">({t("common.optional")})</span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              id="report-photo"
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="block w-full max-w-xs text-xs text-muted file:mr-3 file:h-9 file:cursor-pointer file:rounded-lg file:border file:border-line file:bg-surface-2 file:px-3 file:text-xs file:font-medium file:text-ink hover:file:border-line-strong"
            />
            {photoDataUrl ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setPhotoDataUrl(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                icon={<X aria-hidden="true" className="size-3.5" />}
              >
                {t("alerts.removePhoto")}
              </Button>
            ) : null}
          </div>
          {photoError ? (
            <p role="alert" className="mt-1.5 text-xs text-danger">{photoError}</p>
          ) : (
            <p className="mt-1.5 text-xs text-muted">{t("alerts.reportPhotoHint")}</p>
          )}
          {photoDataUrl ? (
            <div className="mt-3 overflow-hidden rounded-xl border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoDataUrl} alt={t("alerts.photoPreviewAlt")} className="max-h-40 w-full object-cover" />
            </div>
          ) : null}
        </div>
        <Button
          type="submit"
          isLoading={isSubmitting}
          icon={<ImagePlus aria-hidden="true" className="size-4" />}
        >
          {t("alerts.reportSubmit")}
        </Button>
      </form>
    </Panel>
  );
}

function LocalReportsList({ reports }: { reports: LocalReport[] }) {
  const { t, language } = useTranslation();
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      await deleteLocalReport(id);
      toast(t("alerts.reportDeletedToast"), "success");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Panel
      title={t("alerts.myReportsTitle")}
      description={t("alerts.myReportsDesc")}
      action={<Pill>{t("alerts.reportCount", { count: reports.length })}</Pill>}
    >
      {reports.length === 0 ? (
        <EmptyState
          title={t("alerts.noReportsTitle")}
          description={t("alerts.noReportsBody")}
        />
      ) : (
        <ul className="space-y-3">
          {reports.map((report) => (
            <li key={report.id} className="rounded-2xl border border-line bg-surface-2/40 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Pill tone="accent">{t("alerts.onDevicePill")}</Pill>
                    <Pill>{t(CATEGORY_META[report.category].labelKey)}</Pill>
                  </div>
                  <h3 className="mt-2 flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                    <MapPin aria-hidden="true" className="size-3.5 text-muted" />
                    {report.locationLabel}
                  </h3>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  isLoading={busyId === report.id}
                  onClick={() => void handleDelete(report.id)}
                  aria-label={t("alerts.deleteReport")}
                >
                  {busyId === report.id ? null : <Trash2 aria-hidden="true" className="size-4" />}
                </Button>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{report.description}</p>
              {report.photoDataUrl ? (
                <div className="mt-3 overflow-hidden rounded-xl border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={report.photoDataUrl} alt={t("alerts.reportPhotoAlt", { location: report.locationLabel })} className="max-h-44 w-full object-cover" />
                </div>
              ) : null}
              <p className="mt-2.5 text-[11px] text-faint">
                {t("alerts.occurredAt", { time: formatDateTime(report.occurredAt, language) })} ·{" "}
                {t("alerts.savedAt", { time: formatDateTime(report.createdAt, language) })}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
