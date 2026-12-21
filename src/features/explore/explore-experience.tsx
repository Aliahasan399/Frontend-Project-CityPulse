"use client";

import {
  useDeferredValue,
  useMemo,
  useState,
  type KeyboardEvent,
} from "react";
import {
  Crosshair,
  Layers,
  List,
  Map as MapIcon,
  MapPin,
  Search,
  X,
} from "lucide-react";
import { MapLegend } from "@/components/map/map-legend";
import { MapPanel } from "@/components/map/map-panel";
import { MAP_LAYERS, LIVE_SAFE_LAYERS, MAP_LAYER_BY_ID } from "@/components/map/map-layers";
import { PageHeader } from "@/components/shared/page-header";
import { DataStatusBadge, Pill } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/dialog";
import { SegmentedControl } from "@/components/ui/segmented";
import { EmptyState } from "@/components/ui/states";
import { useSavedPlaces } from "@/hooks/use-local-data";
import { useGeolocation } from "@/hooks/use-geolocation";
import { useTranslation } from "@/i18n/useTranslation";
import { searchGazetteer } from "@/data/gazetteer";
import type { GazetteerPlace, MapLayerId, MapStyleId } from "@/types/domain";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";
import {
  FOCUS_POINT_ID,
  buildExploreMapModel,
  type FocusLocation,
} from "@/features/explore/build-explore-data";
import { ExploreDetails } from "@/features/explore/explore-details";

const ALL_LAYER_IDS = MAP_LAYERS.map((layer) => layer.id);

export interface ExploreExperienceProps {
  focus: FocusLocation | null;
  initialSelectedId: string | null;
}

export function ExploreExperience({ focus, initialSelectedId }: ExploreExperienceProps) {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const mapLayerIds = useAppStore((state) => state.mapLayerIds);
  const toggleMapLayer = useAppStore((state) => state.toggleMapLayer);
  const mapStyle = useAppStore((state) => state.mapStyle);
  const setMapStyle = useAppStore((state) => state.setMapStyle);
  const addRecentLocation = useAppStore((state) => state.addRecentLocation);
  const savedPlaces = useSavedPlaces();
  const geolocation = useGeolocation();

  const [now] = useState(() => new Date());
  const [view, setView] = useState<"map" | "list">("map");
  const [localFocus, setLocalFocus] = useState<FocusLocation | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId ?? (focus ? FOCUS_POINT_ID : null),
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  const [layersSheetOpen, setLayersSheetOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [listFilter, setListFilter] = useState("");
  const deferredFilter = useDeferredValue(listFilter);

  const activeFocus = localFocus ?? focus;
  const allowedLayers: MapLayerId[] = dataMode === "demo" ? ALL_LAYER_IDS : LIVE_SAFE_LAYERS;
  const activeLayers = useMemo(
    () => mapLayerIds.filter((layer) => allowedLayers.includes(layer)),
    [mapLayerIds, allowedLayers],
  );

  const model = useMemo(
    () =>
      buildExploreMapModel({
        mode: dataMode,
        now,
        savedPlaces,
        focus: activeFocus,
      }),
    [activeFocus, dataMode, now, savedPlaces],
  );

  const layerCounts = useMemo(() => {
    const counts: Partial<Record<MapLayerId, number>> = {};
    for (const point of model.points) counts[point.layer] = (counts[point.layer] ?? 0) + 1;
    for (const line of model.lines) counts[line.layer] = (counts[line.layer] ?? 0) + 1;
    return counts;
  }, [model]);

  const visiblePoints = useMemo(
    () => model.points.filter((point) => activeLayers.includes(point.layer)),
    [activeLayers, model.points],
  );
  const visibleLines = useMemo(
    () => model.lines.filter((line) => activeLayers.includes(line.layer)),
    [activeLayers, model.lines],
  );

  const selectedPoint = useMemo(
    () => model.points.find((point) => point.id === selectedId) ?? null,
    [model.points, selectedId],
  );
  const selectedLine = useMemo(
    () => model.lines.find((line) => line.id === selectedId) ?? null,
    [model.lines, selectedId],
  );
  const effectiveSelectedId = selectedPoint || selectedLine ? selectedId : null;

  const suggestions = useMemo(() => searchGazetteer(query).slice(0, 5), [query]);

  const listRows = useMemo(() => {
    const needle = deferredFilter.trim().toLowerCase();
    const order = new Map(MAP_LAYERS.map((layer, index) => [layer.id, index]));
    const rows = [
      ...visibleLines.map((line) => ({
        id: line.id,
        layer: line.layer,
        title: line.title,
        subtitle: line.subtitle ?? "",
        color: line.color,
        isLine: true,
      })),
      ...visiblePoints.map((point) => ({
        id: point.id,
        layer: point.layer,
        title: point.title,
        subtitle: point.subtitle ?? "",
        color: point.color,
        isLine: false,
      })),
    ];
    return rows
      .filter(
        (row) =>
          !needle ||
          `${row.title} ${row.subtitle} ${row.layer}`.toLowerCase().includes(needle),
      )
      .sort((a, b) => {
        const layerDiff = (order.get(a.layer) ?? 99) - (order.get(b.layer) ?? 99);
        return layerDiff !== 0 ? layerDiff : a.title.localeCompare(b.title);
      });
  }, [deferredFilter, visibleLines, visiblePoints]);

  function isDesktopViewport(): boolean {
    return typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;
  }

  function handleToggleLayer(layer: MapLayerId) {
    if (!allowedLayers.includes(layer)) return;
    toggleMapLayer(layer);
  }

  function ensurePlacesLayer() {
    if (!mapLayerIds.includes("places")) toggleMapLayer("places");
  }

  function chooseGazetteerPlace(place: GazetteerPlace) {
    setLocalFocus({
      label: place.name,
      area: place.area,
      coordinates: place.coordinates,
      kind: "reference",
    });
    setSelectedId(FOCUS_POINT_ID);
    setQuery("");
    setSearchOpen(false);
    ensurePlacesLayer();
    addRecentLocation({
      id: `place-${place.id}`,
      name: place.name,
      area: place.area,
      coordinates: place.coordinates,
    });
    if (view === "list" && !isDesktopViewport()) setSheetOpen(true);
  }

  function handleSelectFeature(id: string) {
    setSelectedId(id);
    if (!isDesktopViewport()) setSheetOpen(true);
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      const first = suggestions[0];
      if (first) chooseGazetteerPlace(first);
    } else if (event.key === "Escape") {
      setSearchOpen(false);
    }
  }

  function renderLayerList() {
    return (
      <ul className="space-y-1">
        {MAP_LAYERS.map((layer) => {
          const disabled = dataMode === "live" && layer.demoOnly;
          const active = activeLayers.includes(layer.id) && !disabled;
          const count = disabled ? 0 : (layerCounts[layer.id] ?? 0);
          const label = t(layer.labelKey);
          const description = disabled ? t("explore.layerUnavailableLive") : t(layer.descriptionKey);
          return (
            <li key={layer.id}>
              <button
                type="button"
                role="switch"
                aria-checked={active}
                aria-label={`${label}: ${description}`}
                disabled={disabled}
                onClick={() => handleToggleLayer(layer.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors",
                  active
                    ? "border-line-strong bg-surface-2"
                    : "border-transparent hover:bg-surface-2/70",
                  disabled && "cursor-not-allowed opacity-50",
                )}
              >
                {layer.kind === "lines" ? (
                  <span
                    aria-hidden="true"
                    className="h-[4px] w-5 shrink-0 rounded-full"
                    style={{ backgroundColor: layer.color }}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="size-3 shrink-0 rounded-full border-2 border-white/80"
                    style={{ backgroundColor: layer.color }}
                  />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium text-ink">{label}</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                    {description}
                  </span>
                </span>
                {disabled ? (
                  <span className="rounded-full border border-line px-1.5 py-0.5 text-[10px] text-faint">
                    {t("explore.demoOnly")}
                  </span>
                ) : (
                  <span className="rounded-full bg-surface-3 px-1.5 py-0.5 text-[10px] font-medium text-muted tabular">
                    {count}
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors",
                    active ? "border-accent bg-accent" : "border-line-strong bg-surface-3",
                  )}
                >
                  <span
                    className={cn(
                      "block size-3.5 rounded-full transition-transform",
                      active ? "translate-x-[17px] bg-accent-ink" : "translate-x-[2px] bg-ink/60",
                    )}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  const detailsContent = (
    <ExploreDetails
      selectedId={effectiveSelectedId}
      point={selectedPoint}
      line={selectedLine}
      focus={activeFocus}
      onClose={() => {
        setSelectedId(null);
        setSheetOpen(false);
      }}
    />
  );

  return (
    <>
      <PageHeader
        kicker={t("nav.explore")}
        title={t("page.explore.title")}
        description={t("page.explore.description")}
        meta={
          <>
            <DataStatusBadge status={dataMode === "demo" ? "simulated" : "live"} />
            <Pill>{language === "bn" ? "ঢাকা মহানগর" : "Dhaka Metropolitan Area"}</Pill>
            <Pill>
              {activeLayers.length} / {allowedLayers.length} {t("explore.layersActive")}
            </Pill>
          </>
        }
        actions={
          <>
            <SegmentedControl<"map" | "list">
              name="explore-view"
              ariaLabel={t("explore.viewLabel")}
              value={view}
              onChange={setView}
              options={[
                {
                  value: "map",
                  label: t("explore.viewMap"),
                  icon: <MapIcon aria-hidden="true" className="size-3.5" />,
                },
                {
                  value: "list",
                  label: t("explore.viewList"),
                  icon: <List aria-hidden="true" className="size-3.5" />,
                },
              ]}
            />
            <label className="flex items-center gap-2 text-xs text-muted">
              <span className="sr-only sm:not-sr-only">{t("explore.mapStyle")}</span>
              <select
                aria-label={t("explore.mapStyle")}
                value={mapStyle}
                onChange={(event) => setMapStyle(event.target.value as MapStyleId)}
                className="h-10 rounded-xl border border-line bg-surface-2 px-3 text-[13px] font-medium text-ink focus:border-accent focus:outline-none"
              >
                <option value="liberty">{t("explore.styleLiberty")}</option>
                <option value="dark">{t("explore.styleDark")}</option>
                <option value="voyager">{t("explore.styleVoyager")}</option>
              </select>
            </label>
          </>
        }
      />

      {view === "map" ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_370px]">
          <section
            aria-label={t("explore.mapLabel")}
            className="panel relative overflow-hidden p-0"
          >
            <div className="relative h-[58dvh] min-h-[430px] w-full lg:h-[min(73dvh,760px)] lg:min-h-[560px]">
              <MapPanel
                points={model.points}
                lines={model.lines}
                activeLayers={activeLayers}
                selectedId={effectiveSelectedId}
                onSelect={handleSelectFeature}
                onMapClick={() => setSelectedId(null)}
                mapStyle={mapStyle}
                userLocation={geolocation.coordinates}
                ariaLabel={t("explore.mapLabel")}
                focusSelected
                cooperativeGestures={false}
                className="rounded-[21px]"
              />

              <div className="pointer-events-none absolute top-3 left-3 z-10 flex w-[min(292px,calc(100%-84px))] flex-col gap-2">
                <div
                  className="pointer-events-auto relative"
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                      setSearchOpen(false);
                    }
                  }}
                >
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
                  />
                  <input
                    type="search"
                    role="combobox"
                    aria-expanded={searchOpen && query.trim().length > 0}
                    aria-controls="explore-search-suggestions"
                    aria-autocomplete="list"
                    aria-label={t("explore.searchLabel")}
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setSearchOpen(true);
                    }}
                    onFocus={() => setSearchOpen(true)}
                    onKeyDown={handleSearchKeyDown}
                    placeholder={t("explore.searchPlaceholder")}
                    autoComplete="off"
                    className="h-11 w-full rounded-xl border border-line bg-surface/95 pr-3 pl-9 text-[13px] text-ink shadow-[var(--shadow-1)] backdrop-blur placeholder:text-faint focus:border-accent focus:outline-none"
                  />
                  {searchOpen && query.trim().length > 0 ? (
                    <ul
                      id="explore-search-suggestions"
                      role="listbox"
                      aria-label={t("explore.searchLabel")}
                      className="absolute top-full left-0 z-30 mt-1.5 w-full overflow-hidden rounded-2xl border border-line-strong bg-surface p-1.5 shadow-[var(--shadow-2)]"
                    >
                      {suggestions.length === 0 ? (
                        <li className="px-3 py-2 text-xs leading-relaxed text-muted">
                          {t("explore.searchNoMatch")}
                        </li>
                      ) : (
                        suggestions.map((place) => (
                          <li key={place.id} role="option" aria-selected="false">
                            <button
                              type="button"
                              onClick={() => chooseGazetteerPlace(place)}
                              className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-surface-2"
                            >
                              <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
                              <span className="min-w-0">
                                <span className="block text-[13px] font-medium text-ink">{place.name}</span>
                                <span className="block text-[11px] text-muted">
                                  {place.area} · {place.kind}
                                </span>
                              </span>
                            </button>
                          </li>
                        ))
                      )}
                    </ul>
                  ) : null}
                </div>

                <div className="pointer-events-auto flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={geolocation.requestLocation}
                    isLoading={geolocation.status === "locating"}
                    icon={<Crosshair aria-hidden="true" className="size-3.5" />}
                    className="h-9 bg-surface/95 backdrop-blur"
                  >
                    {geolocation.status === "locating" ? t("explore.locating") : t("explore.locate")}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setLayersSheetOpen(true)}
                    icon={<Layers aria-hidden="true" className="size-3.5" />}
                    className="h-9 bg-surface/95 backdrop-blur lg:hidden"
                  >
                    {t("explore.layers")}
                  </Button>
                </div>
              </div>

              {geolocation.message ? (
                <div
                  role="status"
                  className="absolute bottom-4 left-3 z-10 flex max-w-[min(360px,calc(100%-84px))] items-start gap-2 rounded-xl border border-warn/30 bg-surface/95 px-3 py-2 text-xs leading-relaxed text-ink shadow-[var(--shadow-1)] backdrop-blur"
                >
                  <span className="min-w-0 flex-1">{geolocation.message}</span>
                  <button
                    type="button"
                    onClick={geolocation.clearLocation}
                    aria-label={t("common.dismiss")}
                    className="mt-0.5 rounded p-0.5 text-muted hover:text-ink"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                </div>
              ) : null}
            </div>
          </section>

          <aside className="panel max-h-none overflow-hidden p-0 lg:max-h-[min(73dvh,760px)] lg:overflow-y-auto">
            <div className="border-b border-line px-5 py-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-ink">{t("explore.layers")}</h2>
                <span className="text-[11px] text-muted">
                  {activeLayers.length} / {allowedLayers.length}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted">{t("explore.layersHint")}</p>
            </div>
            <div className="border-b border-line p-2.5">{renderLayerList()}</div>
            <div className="px-5 py-4">
              <h2 className="mb-3 font-display text-base font-semibold text-ink">
                {t("explore.selection")}
              </h2>
              {detailsContent}
            </div>
            <div className="border-t border-line px-5 py-4">
              <MapLegend layerIds={activeLayers} />
              <p className="mt-3 text-[11px] leading-relaxed text-faint">
                {t("explore.mapHint")}
              </p>
            </div>
          </aside>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section className="panel p-4 sm:p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">
                  {t("explore.visibleFeatures")}
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  {t("explore.visibleCount", { count: listRows.length, layers: activeLayers.length })}
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
                />
                <input
                  type="search"
                  value={listFilter}
                  onChange={(event) => setListFilter(event.target.value)}
                  placeholder={t("explore.listFilterPlaceholder")}
                  aria-label={t("explore.listFilter")}
                  className="h-10 w-full rounded-xl border border-line bg-surface-2 pr-3 pl-9 text-[13px] text-ink placeholder:text-faint focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div className="mb-3 flex flex-wrap gap-2 lg:hidden">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setLayersSheetOpen(true)}
                icon={<Layers aria-hidden="true" className="size-3.5" />}
              >
                {t("explore.layers")} ({activeLayers.length})
              </Button>
            </div>

            {listRows.length === 0 ? (
              <EmptyState
                title={t("explore.emptyListTitle")}
                description={t("explore.emptyListBody")}
                action={
                  <Button variant="outline" size="sm" onClick={() => setLayersSheetOpen(true)}>
                    {t("explore.manageLayers")}
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-line">
                {listRows.map((row) => {
                  const selected = row.id === effectiveSelectedId;
                  return (
                    <li key={`${row.layer}-${row.id}`}>
                      <button
                        type="button"
                        onClick={() => handleSelectFeature(row.id)}
                        aria-pressed={selected}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors",
                          selected ? "bg-accent-soft" : "hover:bg-surface-2",
                        )}
                      >
                        {row.isLine ? (
                          <span
                            aria-hidden="true"
                            className="h-[4px] w-6 shrink-0 rounded-full"
                            style={{ backgroundColor: row.color }}
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="size-3 shrink-0 rounded-full border-2 border-white/80"
                            style={{ backgroundColor: row.color }}
                          />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-ink">{row.title}</span>
                          <span className="mt-0.5 block truncate text-xs text-muted">{row.subtitle}</span>
                        </span>
                        <span className="hidden shrink-0 rounded-full border border-line px-2 py-0.5 text-[10px] text-muted sm:inline">
                          {t(MAP_LAYER_BY_ID[row.layer].labelKey)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <aside className="panel hidden h-fit p-5 lg:sticky lg:top-24 lg:block">
            <h2 className="mb-3 font-display text-base font-semibold text-ink">
              {t("explore.selection")}
            </h2>
            {detailsContent}
          </aside>
        </div>
      )}

      <Sheet
        open={layersSheetOpen}
        onOpenChange={setLayersSheetOpen}
        title={t("explore.layers")}
        description={t("explore.layersHint")}
        side="bottom"
        closeLabel={t("common.close")}
      >
        <div className="p-2.5 pb-6">{renderLayerList()}</div>
      </Sheet>

      <Sheet
        open={sheetOpen && Boolean(effectiveSelectedId)}
        onOpenChange={(open) => {
          setSheetOpen(open);
        }}
        title={t("explore.selection")}
        side="bottom"
        hideHeader
      >
        <div className="p-5 pb-8">{detailsContent}</div>
      </Sheet>
    </>
  );
}
