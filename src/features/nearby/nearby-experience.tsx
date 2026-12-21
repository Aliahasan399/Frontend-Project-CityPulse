"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  Crosshair,
  Database,
  ExternalLink,
  FlaskConical,
  List,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
} from "lucide-react";
import { MapPanel } from "@/components/map/map-panel";
import type { MapPoint } from "@/components/map/map-types";
import { PageHeader } from "@/components/shared/page-header";
import { DataStatusBadge, Pill } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/inputs";
import { Panel } from "@/components/ui/panel";
import { SegmentedControl } from "@/components/ui/segmented";
import { EmptyState, ErrorState, InlineNotice, LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useGeolocation } from "@/hooks/use-geolocation";
import { addSavedPlace, useSavedPlaces } from "@/hooks/use-local-data";
import { useNearby, type NearbyRequest } from "@/hooks/use-nearby";
import { useTranslation } from "@/i18n/useTranslation";
import {
  formatCoordinates,
  formatDateTime,
  formatDistance,
  formatMeters,
  formatTime,
} from "@/lib/format";
import { haversineKm } from "@/lib/geo";
import { PLACE_CATEGORIES, getPlaceCategoryMeta } from "@/lib/places";
import { useAppStore } from "@/store/app-store";
import { cn, safeExternalUrl } from "@/lib/utils";
import type { Coordinates, EssentialPlace, PlaceCategory } from "@/types/domain";

const SHAHBAGH: Coordinates = [90.3956, 23.7389];
const SHAHBAGH_LABEL = "Shahbagh, Dhaka";
const RADIUS_OPTIONS = [1000, 2000, 3000, 5000];

export interface NearbyInitial {
  category: PlaceCategory;
  center: Coordinates | null;
  centerLabel: string | null;
}

export function NearbyExperience({ initial }: { initial: NearbyInitial }) {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const distanceUnit = useAppStore((state) => state.distanceUnit);
  const mapStyle = useAppStore((state) => state.mapStyle);
  const { toast } = useToast();
  const savedPlaces = useSavedPlaces();
  const geolocation = useGeolocation();

  const [view, setView] = useState<"map" | "list">("map");
  const [draftCategory, setDraftCategory] = useState<PlaceCategory>(initial.category);
  const [draftRadius, setDraftRadius] = useState(3000);
  const [draftCenter, setDraftCenter] = useState<{ label: string; coordinates: Coordinates }>({
    label: initial.centerLabel ?? SHAHBAGH_LABEL,
    coordinates: initial.center ?? SHAHBAGH,
  });
  const [request, setRequest] = useState<NearbyRequest>({
    category: initial.category,
    center: initial.center ?? SHAHBAGH,
    centerLabel: initial.centerLabel ?? SHAHBAGH_LABEL,
    radiusM: 3000,
  });
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const liveEnabled = dataMode === "demo" || hasSearched;
  const { data, isLoading, isFetching, isError, error, refetch } = useNearby(request, {
    enabled: liveEnabled,
  });

  const sortedPlaces = useMemo(() => {
    if (!data) return [];
    return data.places
      .map((place) => ({ place, distanceKm: haversineKm(request.center, place.coordinates) }))
      .filter((item) => item.distanceKm * 1000 <= request.radiusM)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [data, request.center, request.radiusM]);

  const selectedEntry = sortedPlaces.find((item) => item.place.id === selectedPlaceId) ?? null;

  const mapPoints = useMemo<MapPoint[]>(() => {
    const points: MapPoint[] = [
      {
        id: "search-center",
        layer: "services",
        coordinates: request.center,
        title: request.centerLabel,
        subtitle: t("nearby.centerMarker"),
        color: "#F5B544",
        radius: 9,
        category: "center",
      },
    ];
    for (const { place, distanceKm } of sortedPlaces) {
      const meta = getPlaceCategoryMeta(place.category);
      points.push({
        id: `nearby-${place.id}`,
        layer: "services",
        coordinates: place.coordinates,
        title: place.name,
        subtitle: `${language === "bn" ? meta.labelBn : meta.label} · ${formatDistance(distanceKm, distanceUnit, language)} · ${place.area}`,
        color: meta.color,
        radius: 7.5,
        category: place.category,
      });
    }
    return points;
  }, [distanceUnit, language, request.center, request.centerLabel, sortedPlaces, t]);

  function applyDraft(next: Partial<{ category: PlaceCategory; radius: number; center: { label: string; coordinates: Coordinates } }>) {
    const category = next.category ?? draftCategory;
    const radiusM = next.radius ?? draftRadius;
    const center = next.center ?? draftCenter;
    setDraftCategory(category);
    setDraftRadius(radiusM);
    setDraftCenter(center);
    if (dataMode === "demo") {
      setRequest({ category, center: center.coordinates, centerLabel: center.label, radiusM });
      setSelectedPlaceId(null);
    }
  }

  function handleLocate() {
    geolocation.requestLocation();
  }

  function adoptGeolocation() {
    if (!geolocation.coordinates) return;
    applyDraft({
      center: {
        label: t("nearby.centerCurrent"),
        coordinates: geolocation.coordinates,
      },
    });
  }

  function centerOptions(): Array<{ key: string; label: string; coordinates: Coordinates }> {
    const options: Array<{ key: string; label: string; coordinates: Coordinates }> = [
      { key: "shahbagh", label: SHAHBAGH_LABEL, coordinates: SHAHBAGH },
    ];
    if (initial.center && initial.centerLabel) {
      options.push({
        key: "initial",
        label: initial.centerLabel,
        coordinates: initial.center,
      });
    }
    if (geolocation.coordinates) {
      options.push({ key: "current", label: t("nearby.centerCurrent"), coordinates: geolocation.coordinates });
    }
    for (const place of savedPlaces) {
      options.push({
        key: `saved-${place.id}`,
        label: `${place.name} · ${place.area}`,
        coordinates: place.coordinates,
      });
    }
    const deduped = new Map<string, { key: string; label: string; coordinates: Coordinates }>();
    for (const option of options) {
      const key = `${option.coordinates[0].toFixed(4)},${option.coordinates[1].toFixed(4)}`;
      if (!deduped.has(key)) deduped.set(key, option);
    }
    return Array.from(deduped.values());
  }

  function handleCenterSelect(value: string) {
    const option = centerOptions().find((item) => item.key === value);
    if (option) applyDraft({ center: { label: option.label, coordinates: option.coordinates } });
  }

  function handleFind(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequest({
      category: draftCategory,
      center: draftCenter.coordinates,
      centerLabel: draftCenter.label,
      radiusM: draftRadius,
    });
    setSelectedPlaceId(null);
    setHasSearched(true);
  }

  async function handleSave(place: EssentialPlace) {
    setSaving(true);
    try {
      await addSavedPlace({ name: place.name, area: place.area, coordinates: place.coordinates });
      toast(t("explore.savedToast"), "success");
    } finally {
      setSaving(false);
    }
  }

  function isSaved(place: EssentialPlace): boolean {
    return savedPlaces.some(
      (saved) =>
        saved.name === place.name &&
        Math.abs(saved.coordinates[0] - place.coordinates[0]) < 0.0008 &&
        Math.abs(saved.coordinates[1] - place.coordinates[1]) < 0.0008,
    );
  }

  const ready = dataMode === "demo" || hasSearched;
  const categoryMeta = getPlaceCategoryMeta(request.category);
  const currentCenterKey =
    centerOptions().find(
      (option) =>
        Math.abs(option.coordinates[0] - draftCenter.coordinates[0]) < 0.0004 &&
        Math.abs(option.coordinates[1] - draftCenter.coordinates[1]) < 0.0004,
    )?.key ?? "__custom";

  return (
    <>
      <PageHeader
        kicker={<><MapPin aria-hidden="true" className="size-4" />{t("nav.nearby")}</>}
        title={t("page.nearby.title")}
        description={t("page.nearby.description")}
        meta={
          <>
            <DataStatusBadge status={dataMode === "demo" ? "simulated" : data ? data.meta.status : "delayed"} />
            <Pill>
              {language === "bn" ? categoryMeta.labelBn : categoryMeta.label}
            </Pill>
            <Pill>{formatMeters(request.radiusM, language)} · {request.centerLabel}</Pill>
          </>
        }
        actions={
          <SegmentedControl<"map" | "list">
            name="nearby-view"
            ariaLabel={t("explore.viewLabel")}
            value={view}
            onChange={setView}
            options={[
              { value: "map", label: t("explore.viewMap"), icon: <MapIcon aria-hidden="true" className="size-3.5" /> },
              { value: "list", label: t("explore.viewList"), icon: <List aria-hidden="true" className="size-3.5" /> },
            ]}
          />
        }
      />

      <div className="space-y-4">
        <InlineNotice
          tone={dataMode === "demo" ? "warn" : "info"}
          icon={dataMode === "demo" ? <FlaskConical aria-hidden="true" className="size-4" /> : <Database aria-hidden="true" className="size-4" />}
          title={dataMode === "demo" ? t("nearby.demoNoticeTitle") : t("nearby.liveNoticeTitle")}
        >
          {dataMode === "demo" ? t("nearby.demoNoticeBody") : t("nearby.liveNoticeBody")}
        </InlineNotice>

        <Panel bodyClassName="p-4 sm:p-5" ariaLabel={t("nearby.controlsTitle")}>
          <form onSubmit={handleFind} className="space-y-3.5">
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("nearby.categoryLabel")}>
              {PLACE_CATEGORIES.map((category) => {
                const active = draftCategory === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => applyDraft({ category: category.id })}
                    className={cn(
                      "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[12px] font-medium transition-colors",
                      active
                        ? "border-accent/55 bg-accent-soft text-ink"
                        : "border-line bg-surface-2 text-muted hover:border-line-strong hover:text-ink",
                    )}
                  >
                    <span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: category.color }} />
                    {language === "bn" ? category.labelBn : category.label}
                  </button>
                );
              })}
            </div>

            <div className="grid items-end gap-3 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_170px_auto]">
              <Field label={t("nearby.centerLabel")} htmlFor="nearby-center">
                <Select
                  id="nearby-center"
                  value={currentCenterKey}
                  onChange={(event) => handleCenterSelect(event.target.value)}
                >
                  {centerOptions().map((option) => (
                    <option key={option.key} value={option.key}>
                      {option.label}
                    </option>
                  ))}
                  {currentCenterKey === "__custom" ? (
                    <option value="__custom">{draftCenter.label}</option>
                  ) : null}
                </Select>
              </Field>
              <Field label={t("nearby.radiusLabel")} htmlFor="nearby-radius">
                <Select
                  id="nearby-radius"
                  value={draftRadius}
                  onChange={(event) => applyDraft({ radius: Number(event.target.value) })}
                >
                  {RADIUS_OPTIONS.map((radius) => (
                    <option key={radius} value={radius}>
                      {t("nearby.within", { distance: formatMeters(radius, language) })}
                    </option>
                  ))}
                </Select>
              </Field>
              <div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleLocate}
                  isLoading={geolocation.status === "locating"}
                  icon={<Crosshair aria-hidden="true" className="size-4" />}
                  className="w-full"
                >
                  {geolocation.status === "locating" ? t("explore.locating") : t("nearby.useLocation")}
                </Button>
              </div>
              {dataMode === "live" ? (
                <Button type="submit" isLoading={isFetching} icon={<Search aria-hidden="true" className="size-4" />} className="w-full md:w-auto">
                  {t("nearby.findButton")}
                </Button>
              ) : (
                <div className="hidden md:block" aria-hidden="true" />
              )}
            </div>

            {geolocation.coordinates && !centerOptions().some((option) => option.key === "current" && currentCenterKey === "current") ? (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-info/25 bg-info-soft/50 px-3 py-2 text-xs text-muted">
                <span>{t("nearby.locationReady", { coords: formatCoordinates(geolocation.coordinates) })}</span>
                <button type="button" onClick={adoptGeolocation} className="font-semibold text-info hover:underline">
                  {t("nearby.searchHere")}
                </button>
              </div>
            ) : null}
            {geolocation.message ? (
              <p role="status" className="rounded-xl border border-warn/30 bg-warn-soft/60 px-3 py-2 text-xs leading-relaxed text-ink">
                {geolocation.message}
              </p>
            ) : null}
            {dataMode === "live" ? (
              <p className="text-[11px] leading-relaxed text-faint">
                {t("nearby.liveHint")}
              </p>
            ) : null}
          </form>
        </Panel>

        <div className="grid gap-4 lg:grid-cols-12">
          <section
            className={cn("panel overflow-hidden p-0 lg:col-span-7", view === "list" && "hidden")}
            aria-label={t("nearby.mapTitle")}
          >
            <div className="relative h-[380px] sm:h-[430px]">
              <MapPanel
                points={mapPoints}
                activeLayers={["services"]}
                selectedId={selectedPlaceId ? `nearby-${selectedPlaceId}` : null}
                onSelect={(id) => {
                  if (id.startsWith("nearby-")) setSelectedPlaceId(id.replace("nearby-", ""));
                }}
                mapStyle={mapStyle}
                zoom={12.4}
                center={request.center}
                ariaLabel={t("nearby.mapTitle")}
                fitOnDataChange
                focusSelected
                cooperativeGestures
                className="rounded-[21px]"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-accent" />
                {t("nearby.legendCenter")}
                <span aria-hidden="true" className="ml-2 size-2.5 rounded-full bg-info" />
                {t("nearby.legendPlace")}
              </span>
              <span>
                {dataMode === "demo"
                  ? t("nearby.attributionDemo")
                  : data?.meta.id === "osm-nominatim-nearby"
                    ? t("nearby.attributionOsmFallback")
                    : t("nearby.attributionOsm")}
              </span>
            </div>
          </section>

          <section
            className={cn(
              "panel flex max-h-none flex-col overflow-hidden p-0 lg:max-h-[486px]",
              view === "map" ? "lg:col-span-5" : "lg:col-span-12 lg:max-h-[680px]",
            )}
            aria-label={t("nearby.resultsTitle")}
          >
            <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">{t("nearby.resultsTitle")}</h2>
                <p className="mt-0.5 text-[12px] text-muted">
                  {ready && data
                    ? t("nearby.resultsFor", {
                        category: language === "bn" ? categoryMeta.labelBn.toLowerCase() : categoryMeta.label.toLowerCase(),
                        area: request.centerLabel,
                      })
                    : t("nearby.resultsPending")}
                </p>
              </div>
              {data ? <Pill>{t("nearby.resultCount", { count: sortedPlaces.length })}</Pill> : null}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
              {!ready ? (
                <EmptyState
                  icon={<Search aria-hidden="true" className="size-5" />}
                  title={t("nearby.initialTitle")}
                  description={t("nearby.initialBody")}
                  className="my-3"
                />
              ) : isLoading ? (
                <LoadingBlock rows={4} className="p-3" />
              ) : isError ? (
                <ErrorState
                  title={t("nearby.errorTitle")}
                  description={error instanceof Error ? error.message : t("nearby.errorBody")}
                  onRetry={() => void refetch()}
                  className="m-2"
                />
              ) : sortedPlaces.length === 0 ? (
                <EmptyState
                  title={t("nearby.noResultsTitle")}
                  description={t("nearby.noResultsBody")}
                  action={
                    dataMode === "demo" ? (
                      <Button variant="outline" size="sm" onClick={() => applyDraft({ category: "hospital", radius: 5000, center: { label: SHAHBAGH_LABEL, coordinates: SHAHBAGH } })}>
                        {t("nearby.resetSearch")}
                      </Button>
                    ) : undefined
                  }
                  className="my-3"
                />
              ) : (
                <ul className="space-y-1">
                  {sortedPlaces.map(({ place, distanceKm }) => {
                    const meta = getPlaceCategoryMeta(place.category);
                    const active = place.id === selectedPlaceId;
                    return (
                      <li key={place.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedPlaceId(active ? null : place.id)}
                          aria-pressed={active}
                          className={cn(
                            "flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
                            active
                              ? "border-accent/45 bg-accent-soft/60"
                              : "border-transparent hover:bg-surface-2/70",
                          )}
                        >
                          <span
                            className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-lg"
                            style={{ backgroundColor: `${meta.color}22`, color: meta.color }}
                          >
                            <MapPin aria-hidden="true" className="size-3.5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium text-ink">{place.name}</span>
                            <span className="mt-0.5 block truncate text-[11px] text-muted">
                              {language === "bn" ? meta.labelBn : meta.label} · {place.area}
                            </span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block text-[13px] font-semibold text-ink tabular">
                              {formatDistance(distanceKm, distanceUnit, language)}
                            </span>
                            <span className="block text-[10px] text-faint">{t("nearby.away")}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {data ? (
              <div className="border-t border-line px-5 py-3 text-[11px] leading-relaxed text-faint">
                {dataMode === "demo"
                  ? t("nearby.demoSourceNote")
                  : data.meta.id === "osm-nominatim-nearby"
                    ? t("nearby.nominatimSourceNote", {
                        retrieved: formatTime(data.retrievedAt, language),
                      })
                    : t("nearby.osmSourceNote", {
                        observed: data.meta.observedAt
                          ? formatDateTime(data.meta.observedAt, language)
                          : t("common.unknown"),
                        retrieved: formatTime(data.retrievedAt, language),
                      })}
              </div>
            ) : null}
          </section>

          <section className="panel p-5 lg:col-span-12" aria-label={t("nearby.detailsTitle")}>
            {selectedEntry ? (
              <NearbyDetails
                place={selectedEntry.place}
                distanceKm={selectedEntry.distanceKm}
                center={request.center}
                centerLabel={request.centerLabel}
                saved={isSaved(selectedEntry.place)}
                saving={saving}
                onSave={() => void handleSave(selectedEntry.place)}
                dataMode={dataMode}
                dataAttribution={data?.meta.attribution}
              />
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-base font-semibold text-ink">{t("nearby.detailsTitle")}</h2>
                  <p className="mt-1 max-w-[76ch] text-[13px] leading-relaxed text-muted">
                    {ready ? t("nearby.selectHint") : t("nearby.initialBody")}
                  </p>
                </div>
                <Link href="/sources#osm-overpass-nearby" className={buttonClasses("outline", "sm")}>
                  <Database aria-hidden="true" className="size-3.5" />
                  {t("nav.sources")}
                </Link>
              </div>
            )}
          </section>
        </div>

        <InlineNotice tone="neutral" className="text-[12px]">
          {t("nearby.disclaimer")}
        </InlineNotice>
      </div>
    </>
  );
}

export function NearbyDetails({
  place,
  distanceKm,
  center,
  centerLabel,
  saved,
  saving,
  onSave,
  dataMode,
  dataAttribution,
}: {
  place: EssentialPlace;
  distanceKm: number;
  center: Coordinates;
  centerLabel: string;
  saved: boolean;
  saving: boolean;
  onSave: () => void;
  dataMode: "live" | "demo";
  dataAttribution?: string;
}) {
  const { t, language } = useTranslation();
  const distanceUnit = useAppStore((state) => state.distanceUnit);
  const meta = getPlaceCategoryMeta(place.category);
  const [fromLat, fromLng] = [center[1], center[0]];
  const [toLat, toLng] = [place.coordinates[1], place.coordinates[0]];
  const directionsUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${encodeURIComponent(`${fromLat},${fromLng};${toLat},${toLng}`)}`;
  const osmUrl = safeExternalUrl(place.osmUrl);
  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap gap-1.5">
            <Pill tone="accent">{language === "bn" ? meta.labelBn : meta.label}</Pill>
            <DataStatusBadge status={dataMode === "demo" ? "simulated" : "delayed"} compact />
            {place.source === "osm" ? <Pill>OpenStreetMap</Pill> : <Pill>{t("status.demoData")}</Pill>}
          </div>
          <h2 className="font-display text-2xl leading-tight font-semibold text-ink">{place.name}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden="true" className="size-3.5" />
              {place.area}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatCoordinates(place.coordinates)}</span>
          </p>
          <p className="mt-3 text-[13px] leading-relaxed text-muted">
            {t("nearby.distanceDetail", {
              distance: formatDistance(distanceKm, distanceUnit, language),
              center: centerLabel,
            })}
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-faint">
            {dataMode === "demo"
              ? t("nearby.demoDetailNote")
              : t("nearby.osmDetailNote", { attribution: dataAttribution ?? "© OpenStreetMap contributors" })}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            variant={saved ? "secondary" : "primary"}
            size="sm"
            disabled={saved}
            isLoading={saving}
            onClick={onSave}
            icon={saved ? <BookmarkCheck aria-hidden="true" className="size-4" /> : <Bookmark aria-hidden="true" className="size-4" />}
          >
            {saved ? t("explore.savedPlace") : t("explore.savePlace")}
          </Button>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses("outline", "sm")}
          >
            <Navigation aria-hidden="true" className="size-3.5" />
            {t("nearby.directions")}
          </a>
          {osmUrl ? (
            <a
              href={osmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses("ghost", "sm")}
            >
              <ExternalLink aria-hidden="true" className="size-3.5" />
              {t("nearby.openOsm")}
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
