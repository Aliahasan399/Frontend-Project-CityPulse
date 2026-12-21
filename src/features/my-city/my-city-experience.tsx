"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Clock3,
  Download,
  FlaskConical,
  Home,
  MapPin,
  Plus,
  Route as RouteIcon,
  ShieldCheck,
  Trash2,
  Briefcase,
  ExternalLink,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Pill } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { Field, Select, Textarea } from "@/components/ui/inputs";
import { Panel } from "@/components/ui/panel";
import { EmptyState, InlineNotice } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { GAZETTEER, GAZETTEER_BY_ID } from "@/data/gazetteer";
import { getDemoAlerts } from "@/data/demo/alerts";
import { getDemoTrafficCorridors } from "@/data/demo/traffic";
import { getDemoTransitRoute } from "@/data/demo/transit";
import {
  addSavedPlace,
  clearAllLocalData,
  deleteSavedJourney,
  deleteSavedPlace,
  exportLocalData,
  updateJourneyNote,
  updateSavedPlaceCategory,
  useFavorites,
  useSavedJourneys,
  useSavedPlaces,
} from "@/hooks/use-local-data";
import { useStoreHydrated } from "@/hooks/use-store-hydrated";
import { useTranslation } from "@/i18n/useTranslation";
import {
  formatCurrencyBdt,
  formatDateTime,
  formatDistance,
  formatNumber,
  formatTime,
} from "@/lib/format";
import { downloadTextFile } from "@/lib/export";
import { ALL_TRAVEL_MODES, MODE_COLORS, planJourneys } from "@/lib/routing";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";
import type {
  CommuteConfig,
  SavedJourney,
  SavedPlace,
  TravelMode,
} from "@/types/domain";

const SORTED_PLACES = [...GAZETTEER].sort((a, b) => a.name.localeCompare(b.name));

function defaultConfig(config: CommuteConfig | null): CommuteConfig {
  return (
    config ?? {
      fromId: "uttara-north",
      toId: "motijheel",
      modes: ALL_TRAVEL_MODES,
      daysPerWeek: 5,
    }
  );
}

export function MyCityExperience() {
  const hydrated = useStoreHydrated();
  if (!hydrated) {
    return (
      <div className="space-y-4" role="status" aria-label="Loading My City">
        <div className="h-24 animate-pulse rounded-[22px] bg-surface-3/60" />
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="h-[420px] animate-pulse rounded-[22px] bg-surface-3/60 lg:col-span-5" />
          <div className="h-[420px] animate-pulse rounded-[22px] bg-surface-3/60 lg:col-span-7" />
        </div>
      </div>
    );
  }
  return <MyCityContent />;
}

function MyCityContent() {
  const { t, language } = useTranslation();
  const { toast } = useToast();
  const savedPlaces = useSavedPlaces();
  const savedJourneys = useSavedJourneys();
  const favorites = useFavorites();
  const recentSearches = useAppStore((state) => state.recentSearches);
  const recentLocations = useAppStore((state) => state.recentLocations);
  const commuteConfig = useAppStore((state) => state.commuteConfig);
  const setCommuteConfig = useAppStore((state) => state.setCommuteConfig);
  const dataMode = useAppStore((state) => state.dataMode);
  const dataModeSwitch = useAppStore((state) => state.setDataMode);
  const [now] = useState(() => new Date());

  const [placeId, setPlaceId] = useState("shahbagh");
  const [placeCategory, setPlaceCategory] = useState<SavedPlace["category"]>("favorite");
  const [commuteDraft, setCommuteDraft] = useState<CommuteConfig>(() => defaultConfig(commuteConfig));
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const commuteErrors = useMemo(() => {
    const errors: string[] = [];
    if (!GAZETTEER_BY_ID[commuteDraft.fromId] || !GAZETTEER_BY_ID[commuteDraft.toId]) {
      errors.push(t("myCity.errRoute"));
    } else if (commuteDraft.fromId === commuteDraft.toId) {
      errors.push(t("myCity.errSame"));
    }
    if (commuteDraft.modes.length === 0) errors.push(t("myCity.errModes"));
    return errors;
  }, [commuteDraft, t]);

  const commuteOptions = useMemo(() => {
    if (commuteErrors.length > 0) return [];
    return planJourneys({
      originId: commuteDraft.fromId,
      destinationId: commuteDraft.toId,
      departureTime: formatTime(now, "en"),
      modes: commuteDraft.modes,
      preference: "fastest",
      now,
    });
  }, [commuteDraft, commuteErrors.length, now]);

  const slowestMinutes = Math.max(1, ...commuteOptions.map((option) => option.durationMinutes));
  const weeksPerMonth = 4.33;

  function toggleDraftMode(mode: TravelMode) {
    setCommuteDraft((current) => ({
      ...current,
      modes: current.modes.includes(mode)
        ? current.modes.filter((item) => item !== mode)
        : [...current.modes, mode],
    }));
  }

  function handleSaveCommute() {
    if (commuteErrors.length > 0) {
      toast(commuteErrors[0] ?? t("myCity.errRoute"), "error");
      return;
    }
    setCommuteConfig({
      ...commuteDraft,
      modes: ALL_TRAVEL_MODES.filter((mode) => commuteDraft.modes.includes(mode)),
    });
    toast(t("myCity.commuteSavedToast"), "success");
  }

  async function handleAddPlace() {
    const place = GAZETTEER_BY_ID[placeId];
    if (!place) return;
    try {
      const created = await addSavedPlace({
        name: place.name,
        area: place.area,
        coordinates: place.coordinates,
        category: placeCategory === "favorite" ? "favorite" : "favorite",
      });
      if (placeCategory === "home" || placeCategory === "work") {
        await updateSavedPlaceCategory(created.id, placeCategory);
      }
      toast(t("myCity.placeAddedToast"), "success");
    } catch {
      toast(t("myCity.placeFailedToast"), "error");
    }
  }

  async function handleSetCategory(place: SavedPlace, category: SavedPlace["category"]) {
    await updateSavedPlaceCategory(place.id, category);
    toast(t("myCity.placeUpdatedToast"), "success");
  }

  async function handleDeletePlace(id: string) {
    await deleteSavedPlace(id);
    toast(t("myCity.placeDeletedToast"), "success");
  }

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
      setCommuteDraft(defaultConfig(null));
      setDeleteOpen(false);
      toast(t("myCity.deletedAllToast"), "success");
    } finally {
      setDeleting(false);
    }
  }

  const favoriteRoutes = favorites
    .filter((item) => item.kind === "route")
    .map((item) => ({ item, route: getDemoTransitRoute(item.entityId, now) }))
    .filter((entry) => Boolean(entry.route));
  const favoriteCorridors = favorites
    .filter((item) => item.kind === "corridor")
    .map((item) => ({
      item,
      corridor: getDemoTrafficCorridors(now).find((corridor) => corridor.id === item.entityId),
    }))
    .filter((entry) => Boolean(entry.corridor));
  const favoriteAlerts = favorites
    .filter((item) => item.kind === "alert")
    .map((item) => ({
      item,
      alert: getDemoAlerts(now).find((alert) => alert.id === item.entityId),
    }))
    .filter((entry) => Boolean(entry.alert));

  const hasFavorites =
    favoriteRoutes.length + favoriteCorridors.length + favoriteAlerts.length > 0;

  return (
    <>
      <PageHeader
        kicker={<><Bookmark aria-hidden="true" className="size-4" />{t("nav.myCity")}</>}
        title={t("page.myCity.title")}
        description={t("page.myCity.description")}
        meta={
          <>
            <Pill tone="teal">
              <ShieldCheck aria-hidden="true" className="size-3" />
              {t("myCity.onDevicePill")}
            </Pill>
            <Pill>{t("myCity.countPlaces", { count: savedPlaces.length })}</Pill>
            <Pill>{t("myCity.countJourneys", { count: savedJourneys.length })}</Pill>
            <Pill>{t("myCity.countFavorites", { count: favorites.length })}</Pill>
          </>
        }
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => void handleExport()} icon={<Download aria-hidden="true" className="size-3.5" />}>
              {t("myCity.exportData")}
            </Button>
            <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)} icon={<Trash2 aria-hidden="true" className="size-3.5" />}>
              {t("myCity.deleteAll")}
            </Button>
          </>
        }
      />

      <div className="space-y-4">
        <InlineNotice tone="info" icon={<ShieldCheck aria-hidden="true" className="size-4" />} title={t("myCity.privacyTitle")}>
          {t("myCity.privacyBody")}
        </InlineNotice>

        <div className="grid gap-4 lg:grid-cols-12">
          <Panel
            className="lg:col-span-5"
            title={t("myCity.placesTitle")}
            description={t("myCity.placesDesc")}
            action={<Pill>{savedPlaces.length}</Pill>}
          >
            <div className="mb-4 grid gap-2.5 rounded-2xl border border-line bg-surface-2/45 p-3 sm:grid-cols-[minmax(0,1fr)_130px_auto] sm:items-end">
              <Field label={t("myCity.addPlaceLabel")} htmlFor="mycity-place">
                <Select id="mycity-place" value={placeId} onChange={(event) => setPlaceId(event.target.value)} className="h-10">
                  {SORTED_PLACES.map((place) => (
                    <option key={place.id} value={place.id}>
                      {place.name} — {place.area}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("myCity.addPlaceType")} htmlFor="mycity-place-type">
                <Select
                  id="mycity-place-type"
                  value={placeCategory}
                  onChange={(event) => setPlaceCategory(event.target.value as SavedPlace["category"])}
                  className="h-10"
                >
                  <option value="favorite">{t("myCity.catFavorite")}</option>
                  <option value="home">{t("myCity.catHome")}</option>
                  <option value="work">{t("myCity.catWork")}</option>
                </Select>
              </Field>
              <Button onClick={() => void handleAddPlace()} icon={<Plus aria-hidden="true" className="size-4" />} className="h-10">
                {t("myCity.addPlace")}
              </Button>
            </div>

            {savedPlaces.length === 0 ? (
              <EmptyState
                icon={<MapPin aria-hidden="true" className="size-5" />}
                title={t("myCity.noPlacesTitle")}
                description={t("myCity.noPlacesBody")}
              />
            ) : (
              <ul className="space-y-2">
                {savedPlaces.map((place) => (
                  <li key={place.id} className="rounded-2xl border border-line bg-surface-2/40 p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                          {place.category === "home" ? (
                            <Pill tone="accent"><Home aria-hidden="true" className="size-3" />{t("myCity.catHome")}</Pill>
                          ) : place.category === "work" ? (
                            <Pill tone="info"><Briefcase aria-hidden="true" className="size-3" />{t("myCity.catWork")}</Pill>
                          ) : (
                            <Pill>{t("myCity.catFavorite")}</Pill>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-ink">{place.name}</p>
                        <p className="mt-0.5 text-[12px] text-muted">
                          {place.area} · {place.coordinates[1].toFixed(3)}°N, {place.coordinates[0].toFixed(3)}°E
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeletePlace(place.id)}
                        aria-label={t("myCity.removePlace", { name: place.name })}
                        className="flex size-9 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line/70 pt-2.5">
                      <button
                        type="button"
                        disabled={place.category === "home"}
                        onClick={() => void handleSetCategory(place, "home")}
                        className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium text-muted hover:bg-surface-3 hover:text-ink disabled:opacity-40"
                      >
                        <Home aria-hidden="true" className="size-3.5" />
                        {t("myCity.setHome")}
                      </button>
                      <button
                        type="button"
                        disabled={place.category === "work"}
                        onClick={() => void handleSetCategory(place, "work")}
                        className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium text-muted hover:bg-surface-3 hover:text-ink disabled:opacity-40"
                      >
                        <Briefcase aria-hidden="true" className="size-3.5" />
                        {t("myCity.setWork")}
                      </button>
                      <Link
                        href={`/explore?lat=${place.coordinates[1].toFixed(5)}&lng=${place.coordinates[0].toFixed(5)}&label=${encodeURIComponent(place.name)}&area=${encodeURIComponent(place.area)}&kind=reference`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium text-muted hover:bg-surface-3 hover:text-ink"
                      >
                        <MapPin aria-hidden="true" className="size-3.5" />
                        {t("myCity.openMap")}
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            className="lg:col-span-7"
            title={t("myCity.journeysTitle")}
            description={t("myCity.journeysDesc")}
            action={<Pill>{savedJourneys.length}</Pill>}
          >
            {savedJourneys.length === 0 ? (
              <EmptyState
                icon={<RouteIcon aria-hidden="true" className="size-5" />}
                title={t("myCity.noJourneysTitle")}
                description={t("myCity.noJourneysBody")}
                action={
                  <Link href="/journeys" className={buttonClasses("primary", "sm")}>
                    {t("nav.journeys")}
                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  </Link>
                }
              />
            ) : (
              <ul className="space-y-3">
                {savedJourneys.map((journey) => (
                  <SavedJourneyCard key={journey.id} journey={journey} />
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            id="commute"
            className="lg:col-span-12"
            title={t("myCity.commuteTitle")}
            description={t("myCity.commuteDesc")}
            action={
              <div className="flex flex-wrap gap-2">
                {dataMode === "live" ? (
                  <Button variant="outline" size="sm" onClick={() => dataModeSwitch("demo")}>
                    {t("mode.useDemo")}
                  </Button>
                ) : null}
                <Button size="sm" onClick={handleSaveCommute} icon={<RouteIcon aria-hidden="true" className="size-3.5" />}>
                  {t("myCity.commuteSave")}
                </Button>
              </div>
            }
          >
            <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <div className="space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={t("journeys.fromLabel")} htmlFor="commute-from">
                    <Select
                      id="commute-from"
                      value={commuteDraft.fromId}
                      onChange={(event) => setCommuteDraft((current) => ({ ...current, fromId: event.target.value }))}
                    >
                      {SORTED_PLACES.map((place) => (
                        <option key={place.id} value={place.id}>
                          {place.name} — {place.area}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={t("journeys.toLabel")} htmlFor="commute-to">
                    <Select
                      id="commute-to"
                      value={commuteDraft.toId}
                      onChange={(event) => setCommuteDraft((current) => ({ ...current, toId: event.target.value }))}
                    >
                      {SORTED_PLACES.map((place) => (
                        <option key={place.id} value={place.id}>
                          {place.name} — {place.area}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <fieldset>
                  <legend className="mb-1.5 text-[13px] font-medium text-ink">{t("journeys.modesLabel")}</legend>
                  <div className="flex flex-wrap gap-2">
                    {ALL_TRAVEL_MODES.map((mode) => {
                      const active = commuteDraft.modes.includes(mode);
                      return (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleDraftMode(mode)}
                          className={cn(
                            "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[12px] font-medium transition-colors",
                            active
                              ? "border-accent/50 bg-accent-soft text-ink"
                              : "border-line bg-surface-2 text-muted hover:text-ink",
                          )}
                        >
                          <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: active ? MODE_COLORS[mode] : "var(--faint)" }} />
                          {t(`modeName.${mode}`)}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <Field label={t("myCity.daysLabel")} htmlFor="commute-days" hint={t("myCity.daysHint")}>
                  <Select
                    id="commute-days"
                    value={commuteDraft.daysPerWeek}
                    onChange={(event) => setCommuteDraft((current) => ({ ...current, daysPerWeek: Number(event.target.value) }))}
                    className="sm:max-w-40"
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                      <option key={day} value={day}>
                        {t("myCity.daysOption", { count: day })}
                      </option>
                    ))}
                  </Select>
                </Field>
                {commuteErrors.length > 0 ? (
                  <p role="alert" className="rounded-xl border border-danger/25 bg-danger-soft px-3 py-2 text-xs text-danger">
                    {commuteErrors[0]}
                  </p>
                ) : null}
                {commuteConfig &&
                commuteConfig.fromId === commuteDraft.fromId &&
                commuteConfig.toId === commuteDraft.toId &&
                commuteConfig.daysPerWeek === commuteDraft.daysPerWeek &&
                commuteConfig.modes.join(",") === ALL_TRAVEL_MODES.filter((mode) => commuteDraft.modes.includes(mode)).join(",") ? (
                  <p className="text-[11px] text-good">{t("myCity.commuteActive")}</p>
                ) : (
                  <p className="text-[11px] text-muted">{t("myCity.commuteDraftNote")}</p>
                )}
              </div>

              <div className="min-w-0">
                {dataMode === "live" ? (
                  <InlineNotice tone="warn" icon={<FlaskConical aria-hidden="true" className="size-4" />} className="mb-3">
                    {t("myCity.commuteLiveNote")}
                  </InlineNotice>
                ) : null}
                {commuteOptions.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
                    {t("myCity.commuteNoOptions")}
                  </div>
                ) : (
                  <>
                    <div className="-mx-1 overflow-x-auto px-1">
                      <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
                        <caption className="sr-only">{t("myCity.commuteTableCaption")}</caption>
                        <thead>
                          <tr className="border-b border-line">
                            <th scope="col" className="py-2 pr-3 text-xs font-medium text-muted">{t("myCity.colOption")}</th>
                            <th scope="col" className="px-2 py-2 text-right text-xs font-medium text-muted">{t("myCity.colOneWay")}</th>
                            <th scope="col" className="px-2 py-2 text-right text-xs font-medium text-muted">{t("myCity.colWeekly")}</th>
                            <th scope="col" className="px-2 py-2 text-right text-xs font-medium text-muted">{t("myCity.colMonthlyTime")}</th>
                            <th scope="col" className="px-2 py-2 text-right text-xs font-medium text-muted">{t("myCity.colMonthlyCost")}</th>
                            <th scope="col" className="py-2 pl-2 text-right text-xs font-medium text-muted">{t("myCity.colSaved")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {commuteOptions.map((option, index) => {
                            const weeklyMinutes = option.durationMinutes * commuteDraft.daysPerWeek;
                            const monthlyMinutes = weeklyMinutes * weeksPerMonth;
                            const monthlyCost = option.fareBdt * commuteDraft.daysPerWeek * weeksPerMonth;
                            const savedMinutesMonth =
                              (slowestMinutes - option.durationMinutes) * commuteDraft.daysPerWeek * weeksPerMonth;
                            return (
                              <tr key={option.id} className="border-b border-line/70 last:border-b-0">
                                <th scope="row" className="py-2.5 pr-3 text-left font-medium text-ink">
                                  <span className="flex items-center gap-2">
                                    {index === 0 && option.durationMinutes === Math.min(...commuteOptions.map((item) => item.durationMinutes)) ? (
                                      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                                        {t("myCity.fastest")}
                                      </span>
                                    ) : null}
                                    {option.label}
                                  </span>
                                </th>
                                <td className="px-2 py-2.5 text-right text-muted tabular">
                                  {formatNumber(option.durationMinutes, language)} min
                                </td>
                                <td className="px-2 py-2.5 text-right text-muted tabular">
                                  {formatNumber(weeklyMinutes / 60, language, { maximumFractionDigits: 1 })} h
                                </td>
                                <td className="px-2 py-2.5 text-right text-muted tabular">
                                  {formatNumber(monthlyMinutes / 60, language, { maximumFractionDigits: 1 })} h
                                </td>
                                <td className="px-2 py-2.5 text-right text-muted tabular">
                                  {formatCurrencyBdt(monthlyCost, language)}
                                </td>
                                <td className="py-2.5 pl-2 text-right font-medium text-good tabular">
                                  {savedMinutesMonth > 0
                                    ? `${formatNumber(savedMinutesMonth / 60, language, { maximumFractionDigits: 1 })} h`
                                    : "—"}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <p className="mt-3 rounded-xl border border-line bg-surface-2/45 px-3.5 py-3 text-[11px] leading-relaxed text-muted">
                      {t("myCity.commuteAssumptions", {
                        days: commuteDraft.daysPerWeek,
                        weeks: formatNumber(weeksPerMonth, language, { maximumFractionDigits: 2 }),
                      })}
                    </p>
                  </>
                )}
              </div>
            </div>
          </Panel>

          <Panel
            className="lg:col-span-6"
            title={t("myCity.favoritesTitle")}
            description={t("myCity.favoritesDesc")}
          >
            {!hasFavorites ? (
              <EmptyState
                icon={<Bookmark aria-hidden="true" className="size-5" />}
                title={t("myCity.noFavoritesTitle")}
                description={t("myCity.noFavoritesBody")}
              />
            ) : (
              <div className="space-y-4">
                {favoriteRoutes.length > 0 ? (
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">{t("nav.transit")}</p>
                    <ul className="space-y-1">
                      {favoriteRoutes.map(({ item, route }) => (
                        <li key={item.key}>
                          <Link href={`/transit/${route!.id}`} className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-[13px] text-ink transition-colors hover:bg-surface-2">
                            <span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: route!.color }} />
                            <span className="min-w-0 flex-1 truncate">{route!.name}</span>
                            <ArrowRight aria-hidden="true" className="size-3.5 text-faint" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {favoriteCorridors.length > 0 ? (
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">{t("nav.traffic")}</p>
                    <ul className="space-y-1">
                      {favoriteCorridors.map(({ item, corridor }) => (
                        <li key={item.key}>
                          <Link href={`/traffic?corridor=${corridor!.id}`} className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-[13px] text-ink transition-colors hover:bg-surface-2">
                            <span aria-hidden="true" className="size-2.5 rounded-full bg-accent" />
                            <span className="min-w-0 flex-1 truncate">{corridor!.name}</span>
                            <ArrowRight aria-hidden="true" className="size-3.5 text-faint" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {favoriteAlerts.length > 0 ? (
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">{t("nav.alerts")}</p>
                    <ul className="space-y-1">
                      {favoriteAlerts.map(({ item, alert }) => (
                        <li key={item.key}>
                          <Link href={`/alerts?alert=${alert!.id}`} className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-[13px] text-ink transition-colors hover:bg-surface-2">
                            <span aria-hidden="true" className="size-2.5 rounded-full bg-danger" />
                            <span className="min-w-0 flex-1 truncate">{alert!.title}</span>
                            <ArrowRight aria-hidden="true" className="size-3.5 text-faint" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            )}
          </Panel>

          <Panel
            className="lg:col-span-6"
            title={t("myCity.recentTitle")}
            description={t("myCity.recentDesc")}
          >
            {recentSearches.length === 0 && recentLocations.length === 0 ? (
              <EmptyState
                icon={<Clock3 aria-hidden="true" className="size-5" />}
                title={t("myCity.noRecentTitle")}
                description={t("myCity.noRecentBody")}
              />
            ) : (
              <div className="space-y-4">
                {recentSearches.length > 0 ? (
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">{t("shell.searchRecent")}</p>
                    <ul className="space-y-1">
                      {recentSearches.map((item) => (
                        <li key={`${item.id}-${item.at}`}>
                          <Link href={item.href} className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 text-[13px] text-ink transition-colors hover:bg-surface-2">
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-medium">{item.label}</span>
                              {item.subtitle ? <span className="block truncate text-[11px] text-muted">{item.subtitle}</span> : null}
                            </span>
                            <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 text-faint" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {recentLocations.length > 0 ? (
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">{t("myCity.recentLocations")}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {recentLocations.map((location) => (
                        <Link
                          key={`${location.id}-${location.at}`}
                          href={`/explore?lat=${location.coordinates[1].toFixed(5)}&lng=${location.coordinates[0].toFixed(5)}&label=${encodeURIComponent(location.name)}&area=${encodeURIComponent(location.area)}&kind=reference`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-[11px] font-medium text-muted transition-colors hover:text-ink"
                        >
                          <MapPin aria-hidden="true" className="size-3" />
                          {location.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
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
            <Button variant="danger" isLoading={deleting} onClick={() => void handleDeleteAll()} icon={<Trash2 aria-hidden="true" className="size-4" />}>
              {t("myCity.deleteConfirm")}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

function SavedJourneyCard({ journey }: { journey: SavedJourney }) {
  const { t, language } = useTranslation();
  const { toast } = useToast();
  const [note, setNote] = useState(journey.note);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [saved, setSaved] = useState(false);

  const plannerHref = `/journeys?from=${journey.originId}&to=${journey.destinationId}&time=${journey.option.departureTime}&pref=${journey.preference}&modes=${journey.modes.join(",")}`;

  async function handleSaveNote() {
    setSaving(true);
    try {
      await updateJourneyNote(journey.id, note.trim().slice(0, 400));
      setSaved(true);
      toast(t("myCity.noteSavedToast"), "success");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setRemoving(true);
    try {
      await deleteSavedJourney(journey.id);
      toast(t("myCity.journeyDeletedToast"), "success");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <li className="rounded-2xl border border-line bg-surface-2/40 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap gap-1.5">
            <Pill tone="accent">{t("status.simulated")}</Pill>
            <Pill>{journey.option.label}</Pill>
            <Pill>{t(`modeName.${journey.option.modes[0]}`)}</Pill>
          </div>
          <h3 className="font-display text-lg leading-tight font-semibold text-ink">
            {journey.originName} → {journey.destinationName}
          </h3>
          <p className="mt-1 text-[12px] text-muted">
            {t("myCity.savedOn", { time: formatDateTime(journey.savedAt, language) })} ·{" "}
            {t("myCity.departArrive", {
              depart: journey.option.departureTime,
              arrive: journey.option.arrivalTime,
            })}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted">
            <span>{formatNumber(journey.option.durationMinutes, language)} min</span>
            <span>
              {journey.option.fareBdt === 0
                ? t("journeys.free")
                : formatCurrencyBdt(journey.option.fareBdt, language)}
            </span>
            <span>{formatDistance(journey.option.walkingKm, "km", language)} {t("journeys.walking").toLowerCase()}</span>
            <span>{formatNumber(journey.option.emissionsGrams, language)} g CO₂e</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          <Link href={plannerHref} className={buttonClasses("outline", "sm")}>
            <ExternalLink aria-hidden="true" className="size-3.5" />
            {t("myCity.openInPlanner")}
          </Link>
          <Button
            variant="ghost"
            size="icon-sm"
            isLoading={removing}
            onClick={() => void handleDelete()}
            aria-label={t("myCity.deleteJourney", { from: journey.originName, to: journey.destinationName })}
          >
            {removing ? null : <Trash2 aria-hidden="true" className="size-4" />}
          </Button>
        </div>
      </div>

      <div className="mt-3 border-t border-line/70 pt-3">
        <label htmlFor={`note-${journey.id}`} className="mb-1.5 block text-xs font-medium text-muted">
          {t("myCity.noteLabel")}
        </label>
        <Textarea
          id={`note-${journey.id}`}
          value={note}
          maxLength={400}
          onChange={(event) => {
            setNote(event.target.value);
            setSaved(false);
          }}
          placeholder={t("myCity.notePlaceholder")}
          className="min-h-20 text-[13px]"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-faint">
            {saved ? t("myCity.noteSaved") : t("myCity.noteHint", { count: note.length })}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {journey.option.warnings.slice(0, 1).map((warning) => (
              <span key={warning} className="inline-flex items-center gap-1 text-[11px] text-warn">
                <FlaskConical aria-hidden="true" className="size-3" />
                {t("myCity.hasDemoNotice")}
              </span>
            ))}
            <Button variant="secondary" size="sm" isLoading={saving} onClick={() => void handleSaveNote()} disabled={note === journey.note}>
              {t("myCity.noteSave")}
            </Button>
          </div>
        </div>
      </div>
    </li>
  );
}
