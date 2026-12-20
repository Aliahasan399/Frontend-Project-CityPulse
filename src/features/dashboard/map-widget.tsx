"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { MapLegend } from "@/components/map/map-legend";
import { LIVE_SAFE_LAYERS, MAP_LAYERS } from "@/components/map/map-layers";
import { MapPanel } from "@/components/map/map-panel";
import { Panel } from "@/components/ui/panel";
import { buttonClasses } from "@/components/ui/button";
import { useSavedPlaces } from "@/hooks/use-local-data";
import { useTranslation } from "@/i18n/useTranslation";
import { buildExploreMapModel } from "@/features/explore/build-explore-data";
import { useAppStore } from "@/store/app-store";

const ALL_LAYERS = MAP_LAYERS.map((layer) => layer.id);

export function MapWidget({ compact }: { compact: boolean }) {
  const { t, language } = useTranslation();
  const dataMode = useAppStore((state) => state.dataMode);
  const mapLayerIds = useAppStore((state) => state.mapLayerIds);
  const mapStyle = useAppStore((state) => state.mapStyle);
  const savedPlaces = useSavedPlaces();
  const [now] = useState(() => new Date());
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const model = useMemo(
    () => buildExploreMapModel({ mode: dataMode, now, savedPlaces, focus: null }),
    [dataMode, now, savedPlaces],
  );
  const allowed = dataMode === "demo" ? ALL_LAYERS : LIVE_SAFE_LAYERS;
  const activeLayers = mapLayerIds.filter((layer) => allowed.includes(layer));
  const selectedPoint = model.points.find((point) => point.id === selectedId) ?? null;
  const selectedLine = model.lines.find((line) => line.id === selectedId) ?? null;
  const selected = selectedPoint ?? selectedLine;

  return (
    <Panel
      className="h-full overflow-hidden"
      bodyClassName="p-0 sm:p-0"
      title={t("dash.mapTitle")}
      description={
        dataMode === "demo"
          ? t("dash.mapDescDemo")
          : t("dash.mapDescLive")
      }
      action={
        <Link href="/explore" className={buttonClasses("outline", "sm")}>
          {t("nav.explore")}
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      }
    >
      <div className="px-2 sm:px-3">
        <div
          className={
            compact
              ? "h-[280px] overflow-hidden rounded-2xl border border-line sm:h-[320px]"
              : "h-[330px] overflow-hidden rounded-2xl border border-line sm:h-[380px] xl:h-[420px]"
          }
        >
          <MapPanel
            points={model.points}
            lines={model.lines}
            activeLayers={activeLayers}
            selectedId={selectedId}
            onSelect={(id) => setSelectedId((current) => (current === id ? null : id))}
            onMapClick={() => setSelectedId(null)}
            mapStyle={mapStyle}
            zoom={11.7}
            center={[90.3956, 23.7465]}
            ariaLabel={t("dash.mapTitle")}
            focusSelected
            cooperativeGestures
            className="rounded-[15px]"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
        <MapLegend layerIds={activeLayers} />
        {activeLayers.length === 0 ? (
          <span className="text-[11px] text-muted">{t("dash.mapNoLayers")}</span>
        ) : null}
        {selected ? (
          <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
            <span className="min-w-0 truncate text-[12px] text-muted">
              <span className="font-medium text-ink">{selected.title}</span>
              {selected.subtitle ? ` · ${selected.subtitle}` : ""}
            </span>
            <Link
              href={`/explore?selected=${encodeURIComponent(selected.id)}`}
              className="shrink-0 text-[12px] font-medium text-accent hover:underline"
            >
              {language === "bn" ? "বিস্তারিত" : "Details"}
            </Link>
          </div>
        ) : (
          <span className="text-[11px] text-faint">{t("dash.mapHint")}</span>
        )}
      </div>
    </Panel>
  );
}
