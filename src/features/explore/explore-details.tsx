"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Bus,
  ExternalLink,
  Gauge,
  MapPin,
  Route as RouteIcon,
  Siren,
  TrainFront,
  Trash2,
  Wind,
  X,
} from "lucide-react";
import type { MapLine, MapPoint } from "@/components/map/map-types";
import { DataStatusBadge, Pill, SeverityBadge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import {
  addSavedPlace,
  deleteSavedPlace,
  useSavedPlaces,
} from "@/hooks/use-local-data";
import { useTranslation } from "@/i18n/useTranslation";
import { GAZETTEER_BY_ID } from "@/data/gazetteer";
import type { GazetteerPlace } from "@/types/domain";
import { getDemoAlerts } from "@/data/demo/alerts";
import { getDemoAirQualitySnapshot } from "@/data/demo/air-quality";
import { getDemoPlaces } from "@/data/demo/nearby";
import { getDemoTrafficCorridors } from "@/data/demo/traffic";
import {
  DEMO_STOPS_BY_ID,
  TRANSIT_MODE_LABELS,
  getDemoTransitRoute,
  getDemoTransitRoutes,
} from "@/data/demo/transit";
import { getAqiCategory } from "@/lib/air-quality";
import { getPlaceCategoryMeta } from "@/lib/places";
import {
  formatCoordinates,
  formatCurrencyBdt,
  formatDistance,
  formatTime,
} from "@/lib/format";
import {
  SEVERITY_COLORS,
  SEVERITY_LABELS,
  type FocusLocation,
} from "@/features/explore/build-explore-data";
import { currentDhakaHour } from "@/data/demo/traffic";
import { readingFromCorridor } from "@/lib/traffic";
import type { SavedPlace } from "@/types/domain";

interface ExploreDetailsProps {
  selectedId: string | null;
  point: MapPoint | null;
  line: MapLine | null;
  focus: FocusLocation | null;
  onClose: () => void;
  className?: string;
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line py-2 last:border-b-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-right text-[13px] font-medium text-ink">{value}</dd>
    </div>
  );
}

function SavePlaceButton({
  name,
  area,
  coordinates,
  savedPlaces,
}: {
  name: string;
  area: string;
  coordinates: [number, number];
  savedPlaces: SavedPlace[];
}) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const alreadySaved = savedPlaces.some(
    (place) =>
      place.name === name &&
      Math.abs(place.coordinates[0] - coordinates[0]) < 0.0008 &&
      Math.abs(place.coordinates[1] - coordinates[1]) < 0.0008,
  );

  async function handleSave() {
    setBusy(true);
    try {
      await addSavedPlace({ name, area, coordinates });
      toast(t("explore.savedToast"), "success");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      variant={alreadySaved ? "secondary" : "primary"}
      size="sm"
      disabled={alreadySaved}
      isLoading={busy}
      onClick={handleSave}
      icon={
        alreadySaved ? (
          <BookmarkCheck aria-hidden="true" className="size-4" />
        ) : (
          <Bookmark aria-hidden="true" className="size-4" />
        )
      }
    >
      {alreadySaved ? t("explore.savedPlace") : t("explore.savePlace")}
    </Button>
  );
}

export function ExploreDetails({
  selectedId,
  point,
  line,
  focus,
  onClose,
  className,
}: ExploreDetailsProps) {
  const { t, language } = useTranslation();
  const savedPlaces = useSavedPlaces();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  if (!selectedId || (!point && !line)) {
    return (
      <div className={className}>
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface-2/40 px-4 py-5 text-center">
          <span className="mx-auto mb-2 flex size-10 items-center justify-center rounded-2xl bg-surface-3 text-muted">
            <MapPin aria-hidden="true" className="size-4" />
          </span>
          <p className="text-sm font-semibold text-ink">{t("explore.noSelection")}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            {t("explore.noSelectionBody")}
          </p>
        </div>
      </div>
    );
  }

  const fallbackTitle = point?.title ?? line?.title ?? "Selected feature";
  const fallbackSubtitle = point?.subtitle ?? line?.subtitle ?? "";

  if (point) {
    const id = point.id;
    const closeButton = (
      <button
        type="button"
        onClick={onClose}
        aria-label={t("explore.closeDetails")}
        className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    );

    if (id.startsWith("stop-")) {
      const stop = DEMO_STOPS_BY_ID[id.replace("stop-", "")];
      if (stop) {
        const routes = getDemoTransitRoutes().filter((route) => route.stopIds.includes(stop.id));
        return (
          <div className={className}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="mb-1.5 flex flex-wrap gap-1.5">
                  {stop.modes.map((mode) => (
                    <Pill key={mode} tone="teal">
                      {mode === "metro" ? (
                        <TrainFront aria-hidden="true" className="size-3" />
                      ) : (
                        <Bus aria-hidden="true" className="size-3" />
                      )}
                      {TRANSIT_MODE_LABELS[mode][language]}
                    </Pill>
                  ))}
                  <Pill tone="accent">{t("status.simulated")}</Pill>
                </div>
                <h3 className="font-display text-xl leading-tight font-semibold text-ink">
                  {language === "bn" && stop.nameBn ? stop.nameBn : stop.name}
                </h3>
                <p className="mt-0.5 text-[13px] text-muted">
                  {stop.area} · {stop.isInterchange ? "Interchange station" : "Transit stop"}
                </p>
              </div>
              {closeButton}
            </div>
            <dl className="mt-3">
              <DetailRow label={t("explore.coordinates")} value={formatCoordinates(stop.coordinates)} />
              <DetailRow
                label="Step-free flag (demo)"
                value={stop.stepFree ? t("common.yes") : t("common.no")}
              />
            </dl>
            {routes.length > 0 ? (
              <div className="mt-3">
                <p className="text-xs font-medium text-muted">{t("explore.servingRoutes")}</p>
                <div className="mt-2 space-y-1.5">
                  {routes.map((route) => (
                    <Link
                      key={route.id}
                      href={`/transit/${route.id}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2 text-[13px] font-medium text-ink transition-colors hover:border-line-strong"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: route.color }}
                        />
                        <span className="truncate">{route.name}</span>
                      </span>
                      <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-muted" />
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <SavePlaceButton
                name={stop.name}
                area={stop.area}
                coordinates={stop.coordinates}
                savedPlaces={savedPlaces}
              />
              <Link href="/journeys" className={buttonClasses("outline", "sm")}>
                <RouteIcon aria-hidden="true" className="size-4" />
                {t("explore.planJourney")}
              </Link>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-faint">
              Station sequence is a curated reference. Flags, routes, and timings in demo mode are simulated.
            </p>
          </div>
        );
      }
    }

    if (id.startsWith("air-")) {
      const stationId = id.replace("air-", "");
      const snapshot = getDemoAirQualitySnapshot(stationId);
      const category = getAqiCategory(snapshot.current.usAqi);
      return (
        <div className={className}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="mb-1.5 flex flex-wrap gap-1.5">
                <Pill tone="accent">{t("status.simulated")}</Pill>
                <Pill>{t("nav.environment")}</Pill>
              </div>
              <h3 className="font-display text-xl leading-tight font-semibold text-ink">
                {language === "bn" && snapshot.station.nameBn
                  ? snapshot.station.nameBn
                  : snapshot.station.name}
              </h3>
              <p className="mt-0.5 text-[13px] text-muted">
                {snapshot.station.area} · Demonstration station
              </p>
            </div>
            {closeButton}
          </div>
          <div className="mt-4 flex items-end gap-3">
            <span className="font-display text-5xl leading-none font-semibold text-ink tabular">
              {snapshot.current.usAqi ?? "—"}
            </span>
            <div className="pb-1">
              <p className="text-xs text-muted">US AQI</p>
              <p className="text-sm font-medium text-ink">{category.label}</p>
            </div>
          </div>
          <dl className="mt-3">
            <DetailRow label="PM2.5" value={`${snapshot.current.pm25 ?? "—"} µg/m³`} />
            <DetailRow label="PM10" value={`${snapshot.current.pm10 ?? "—"} µg/m³`} />
            <DetailRow label={t("explore.observed")} value={formatTime(snapshot.observedAt ?? snapshot.retrievedAt, language)} />
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/environment?station=${stationId}`} className={buttonClasses("primary", "sm")}>
              <Wind aria-hidden="true" className="size-4" />
              {t("explore.openAirQuality")}
            </Link>
            <SavePlaceButton
              name={snapshot.station.name}
              area={snapshot.station.area}
              coordinates={snapshot.station.coordinates}
              savedPlaces={savedPlaces}
            />
          </div>
        </div>
      );
    }

    if (id.startsWith("alert-")) {
      const alertId = id.replace("alert-", "");
      const alert = getDemoAlerts().find((item) => item.id === alertId);
      if (alert) {
        return (
          <div className={className}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="mb-1.5 flex flex-wrap gap-1.5">
                  <SeverityBadge severity={alert.severity} />
                  <Pill tone="accent">{t("status.simulated")}</Pill>
                </div>
                <h3 className="font-display text-xl leading-tight font-semibold text-ink">
                  {alert.title}
                </h3>
                <p className="mt-0.5 text-[13px] text-muted">
                  {alert.area} · {formatTime(alert.updatedAt, language)}
                </p>
              </div>
              {closeButton}
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">{alert.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/alerts?alert=${alert.id}`} className={buttonClasses("primary", "sm")}>
                <Siren aria-hidden="true" className="size-4" />
                {t("explore.openAlert")}
              </Link>
            </div>
          </div>
        );
      }
    }

    if (id.startsWith("service-")) {
      const service = getDemoPlaces().find((place) => `service-${place.id}` === id);
      if (service) {
        const category = getPlaceCategoryMeta(service.category);
        return (
          <div className={className}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="mb-1.5 flex flex-wrap gap-1.5">
                  <Pill tone="teal">{language === "bn" ? category.labelBn : category.label}</Pill>
                  <Pill tone="accent">{t("status.simulated")}</Pill>
                </div>
                <h3 className="font-display text-xl leading-tight font-semibold text-ink">
                  {service.name}
                </h3>
                <p className="mt-0.5 text-[13px] text-muted">
                  {service.area} · Demonstration place
                </p>
              </div>
              {closeButton}
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              Demo fixture for map exploration. Verify location, opening hours, and emergency details
              independently before travelling.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/nearby?category=${service.category}`} className={buttonClasses("outline", "sm")}>
                <MapPin aria-hidden="true" className="size-4" />
                {t("nav.nearby")}
              </Link>
              <SavePlaceButton
                name={service.name}
                area={service.area}
                coordinates={service.coordinates}
                savedPlaces={savedPlaces}
              />
            </div>
          </div>
        );
      }
    }

    if (id.startsWith("saved-")) {
      const savedId = id.replace("saved-", "");
      const saved = savedPlaces.find((place) => place.id === savedId);
      if (saved) {
        async function handleRemove() {
          setBusy(true);
          try {
            await deleteSavedPlace(savedId);
            toast(t("explore.removedToast"), "success");
            onClose();
          } finally {
            setBusy(false);
          }
        }
        return (
          <div className={className}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="mb-1.5 flex flex-wrap gap-1.5">
                  <Pill tone="accent">
                    {saved.category === "home" ? "Home" : saved.category === "work" ? "Work" : "Saved place"}
                  </Pill>
                </div>
                <h3 className="font-display text-xl leading-tight font-semibold text-ink">
                  {saved.name}
                </h3>
                <p className="mt-0.5 text-[13px] text-muted">{saved.area}</p>
              </div>
              {closeButton}
            </div>
            <dl className="mt-3">
              <DetailRow label={t("explore.coordinates")} value={formatCoordinates(saved.coordinates)} />
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="danger"
                size="sm"
                isLoading={busy}
                onClick={handleRemove}
                icon={<Trash2 aria-hidden="true" className="size-4" />}
              >
                {t("explore.removeSaved")}
              </Button>
              <Link href="/my-city" className={buttonClasses("outline", "sm")}>
                {t("nav.myCity")}
              </Link>
            </div>
          </div>
        );
      }
    }

    if (id === "focus-location" && focus) {
      const osmUrl = `https://www.openstreetmap.org/?mlat=${focus.coordinates[1].toFixed(6)}&mlon=${focus.coordinates[0].toFixed(6)}#map=16/${focus.coordinates[1].toFixed(5)}/${focus.coordinates[0].toFixed(5)}`;
      const nearbyHref = `/nearby?lat=${focus.coordinates[1]}&lng=${focus.coordinates[0]}&label=${encodeURIComponent(focus.label)}`;
      return (
        <div className={className}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="mb-1.5 flex flex-wrap gap-1.5">
                <Pill tone="accent">
                  {focus.kind === "external" ? "OpenStreetMap search" : "Searched location"}
                </Pill>
              </div>
              <h3 className="font-display text-xl leading-tight font-semibold text-ink">
                {focus.label}
              </h3>
              <p className="mt-0.5 text-[13px] text-muted">{focus.area}</p>
            </div>
            {closeButton}
          </div>
          <dl className="mt-3">
            <DetailRow label={t("explore.coordinates")} value={formatCoordinates(focus.coordinates)} />
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <SavePlaceButton
              name={focus.label}
              area={focus.area}
              coordinates={focus.coordinates}
              savedPlaces={savedPlaces}
            />
            <Link href={nearbyHref} className={buttonClasses("outline", "sm")}>
              <MapPin aria-hidden="true" className="size-4" />
              {t("explore.findNearby")}
            </Link>
            <a
              href={osmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses("ghost", "sm")}
            >
              <ExternalLink aria-hidden="true" className="size-4" />
              {t("explore.openInOsm")}
            </a>
          </div>
        </div>
      );
    }

    if (id.startsWith("place-")) {
      const placeId = id.replace("place-", "");
      const place: GazetteerPlace | undefined = GAZETTEER_BY_ID[placeId];
      if (place) {
        const planHref = `/journeys?to=${place.id}`;
        const osmUrl = `https://www.openstreetmap.org/?mlat=${place.coordinates[1].toFixed(6)}&mlon=${place.coordinates[0].toFixed(6)}#map=16/${place.coordinates[1].toFixed(5)}/${place.coordinates[0].toFixed(5)}`;
        return (
          <div className={className}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="mb-1.5 flex flex-wrap gap-1.5">
                  <Pill>{place.kind === "station" ? "Transit node" : place.kind === "landmark" ? "Landmark" : "Area"}</Pill>
                  <Pill>{t("status.historical")}</Pill>
                </div>
                <h3 className="font-display text-xl leading-tight font-semibold text-ink">
                  {language === "bn" && place.nameBn ? place.nameBn : place.name}
                </h3>
                <p className="mt-0.5 text-[13px] text-muted">
                  {place.area} · Curated gazetteer reference
                </p>
              </div>
              {closeButton}
            </div>
            <dl className="mt-3">
              <DetailRow label={t("explore.coordinates")} value={formatCoordinates(place.coordinates)} />
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <SavePlaceButton
                name={place.name}
                area={place.area}
                coordinates={place.coordinates}
                savedPlaces={savedPlaces}
              />
              <Link href={planHref} className={buttonClasses("outline", "sm")}>
                <RouteIcon aria-hidden="true" className="size-4" />
                {t("explore.planHere")}
              </Link>
              <a
                href={osmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses("ghost", "sm")}
              >
                <ExternalLink aria-hidden="true" className="size-4" />
                {t("explore.openInOsm")}
              </a>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-faint">
              Gazetteer coordinates are approximate reference points from CityPulse&apos;s curated Dhaka list.
            </p>
          </div>
        );
      }
    }

    return (
      <div className={className}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-ink">{point.title}</h3>
            <p className="mt-0.5 text-[13px] text-muted">{point.subtitle}</p>
          </div>
          {closeButton}
        </div>
        <p className="mt-3 text-[13px] text-muted">{formatCoordinates(point.coordinates)}</p>
      </div>
    );
  }

  if (line) {
    const id = line.id;
    const now = new Date();
    if (id.startsWith("corridor-")) {
      const corridorId = id.replace("corridor-", "");
      const corridor = getDemoTrafficCorridors(now).find((item) => item.id === corridorId);
      if (corridor) {
        const reading = readingFromCorridor(corridor, currentDhakaHour(now), now);
        return (
          <div className={className}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="mb-1.5 flex flex-wrap gap-1.5">
                  <SeverityBadge severity={reading.severity} kind="traffic" />
                  <Pill tone="accent">{t("status.simulated")}</Pill>
                </div>
                <h3 className="font-display text-xl leading-tight font-semibold text-ink">
                  {language === "bn" && corridor.nameBn ? corridor.nameBn : corridor.name}
                </h3>
                <p className="mt-0.5 text-[13px] text-muted">
                  {corridor.from} → {corridor.to}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t("explore.closeDetails")}
                className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
            <div className="mt-4 flex items-end gap-3">
              <span
                className="font-display text-5xl leading-none font-semibold tabular"
                style={{ color: SEVERITY_COLORS[reading.severity] }}
              >
                {reading.index}
              </span>
              <div className="pb-1">
                <p className="text-xs text-muted">Congestion index · {SEVERITY_LABELS[reading.severity]}</p>
                <p className="text-sm font-medium text-ink">
                  {reading.travelMinutes} min now vs {reading.freeFlowMinutes} min free-flow
                </p>
              </div>
            </div>
            <dl className="mt-3">
              <DetailRow label="Average speed" value={`${reading.avgSpeedKph} km/h`} />
              <DetailRow label="Corridor length" value={formatDistance(corridor.lengthKm, "km", language)} />
              <DetailRow label="Demo reference hour" value={`${String(reading.hour).padStart(2, "0")}:00`} />
            </dl>
            <div className="mt-4">
              <Link href={`/traffic?corridor=${corridor.id}`} className={buttonClasses("primary", "sm")}>
                <Gauge aria-hidden="true" className="size-4" />
                {t("explore.openTraffic")}
              </Link>
            </div>
          </div>
        );
      }
    }
    if (id.startsWith("route-")) {
      const routeId = id.replace("route-", "");
      const route = getDemoTransitRoute(routeId, now);
      if (route) {
        return (
          <div className={className}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="mb-1.5 flex flex-wrap gap-1.5">
                  <Pill tone="teal">
                    <Bus aria-hidden="true" className="size-3" />
                    {TRANSIT_MODE_LABELS[route.mode][language]}
                  </Pill>
                  <Pill tone="accent">{t("status.simulated")}</Pill>
                </div>
                <h3 className="font-display text-xl leading-tight font-semibold text-ink">
                  {language === "bn" && route.nameBn ? route.nameBn : route.name}
                </h3>
                <p className="mt-0.5 text-[13px] text-muted">{route.operator}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t("explore.closeDetails")}
                className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">{route.summary}</p>
            <dl className="mt-3">
              <DetailRow label="Stops" value={route.stopIds.length} />
              <DetailRow label="Headway (demo)" value={`${route.headwayMinutes} min`} />
              <DetailRow
                label="Fare band (demo)"
                value={`${formatCurrencyBdt(route.fareMin, language)}–${formatCurrencyBdt(route.fareMax, language)}`}
              />
            </dl>
            <div className="mt-4">
              <Link href={`/transit/${route.id}`} className={buttonClasses("primary", "sm")}>
                <RouteIcon aria-hidden="true" className="size-4" />
                {t("explore.openRoute")}
              </Link>
            </div>
          </div>
        );
      }
    }
  }

  return (
    <div className={className}>
      <p className="text-sm font-semibold text-ink">{fallbackTitle}</p>
      <p className="mt-1 text-[13px] text-muted">{fallbackSubtitle}</p>
      <div className="mt-3">
        <DataStatusBadge status="simulated" />
      </div>
    </div>
  );
}
