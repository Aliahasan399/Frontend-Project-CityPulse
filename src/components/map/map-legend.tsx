"use client";

import { MAP_LAYERS } from "@/components/map/map-layers";
import type { MapLayerId } from "@/types/domain";
import { useTranslation } from "@/i18n/useTranslation";
import { cn } from "@/lib/utils";

export function MapLegend({
  layerIds,
  className,
}: {
  layerIds: MapLayerId[];
  className?: string;
}) {
  const { t } = useTranslation();
  const layers = MAP_LAYERS.filter((layer) => layerIds.includes(layer.id));
  if (layers.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5", className)}>
      {layers.map((layer) => (
        <li key={layer.id} className="flex items-center gap-1.5 text-[11px] text-muted">
          {layer.kind === "lines" ? (
            <span
              aria-hidden="true"
              className="h-[3px] w-4 rounded-full"
              style={{ backgroundColor: layer.color }}
            />
          ) : (
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full border border-white/70"
              style={{ backgroundColor: layer.color }}
            />
          )}
          {t(layer.labelKey)}
        </li>
      ))}
    </ul>
  );
}
