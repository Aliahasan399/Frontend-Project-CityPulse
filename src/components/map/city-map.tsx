"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Map as MapLibreMap,
  Marker,
  LngLatBounds,
  setWorkerUrl,
  type AddLayerObject,
  type GeoJSONSource,
  type MapMouseEvent,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type {
  Feature,
  FeatureCollection,
  LineString,
  Point as GeoPoint,
} from "geojson";
import { LocateFixed, MapPinned, Minus, Plus } from "lucide-react";
import { getMapStyleUrl } from "@/lib/maps/styles";
import { cn } from "@/lib/utils";
import type { Coordinates, MapLayerId, MapStyleId } from "@/types/domain";
import type { CityMapProps, MapLine, MapPoint } from "@/components/map/map-types";

setWorkerUrl(
  new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString(),
);

const POINT_LAYERS: MapLayerId[] = [
  "metro",
  "busStops",
  "airStations",
  "incidents",
  "roadworks",
  "services",
  "saved",
  "places",
];
const LINE_LAYERS: MapLayerId[] = ["traffic", "busRoutes"];

const POINT_RADIUS = ["case", ["==", ["get", "selected"], true], ["+", ["get", "radius"], 2.5], ["get", "radius"]];
const POINT_STROKE_WIDTH = ["case", ["==", ["get", "selected"], true], 3.5, 2];
const POINT_STROKE_COLOR = ["case", ["==", ["get", "selected"], true], "#F5B544", "#FFFFFF"];
const LINE_WIDTH = ["case", ["==", ["get", "selected"], true], ["+", ["get", "width"], 4], ["get", "width"]];
const LINE_CASING_WIDTH = ["+", LINE_WIDTH, 3];

function sourceIdForPoints(layer: MapLayerId): string {
  return `cp-points-${layer}`;
}

function sourceIdForLines(layer: MapLayerId): string {
  return `cp-lines-${layer}`;
}

function pointLayerIds(layer: MapLayerId): string[] {
  return [
    `cp-${layer}-clusters`,
    `cp-${layer}-cluster-count`,
    `cp-${layer}-selected`,
    `cp-${layer}-points`,
  ];
}

function lineLayerIds(layer: MapLayerId): string[] {
  return [`cp-${layer}-casing`, `cp-${layer}-line`, `cp-${layer}-highlight`];
}

function buildPointFeatures(
  points: MapPoint[],
  layer: MapLayerId,
  selectedId: string | null,
): FeatureCollection<GeoPoint> {
  const features: Array<Feature<GeoPoint>> = points
    .filter((point) => point.layer === layer)
    .map((point) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: point.coordinates },
      properties: {
        id: point.id,
        layer: point.layer,
        title: point.title,
        subtitle: point.subtitle ?? "",
        color: point.color,
        radius: point.radius ?? 6.5,
        selected: point.id === selectedId,
      },
    }));
  return { type: "FeatureCollection", features };
}

function buildLineFeatures(
  lines: MapLine[],
  layer: MapLayerId,
  selectedId: string | null,
): FeatureCollection<LineString> {
  const features: Array<Feature<LineString>> = lines
    .filter((line) => line.layer === layer)
    .map((line) => ({
      type: "Feature",
      geometry: { type: "LineString", coordinates: line.coordinates },
      properties: {
        id: line.id,
        layer: line.layer,
        title: line.title,
        subtitle: line.subtitle ?? "",
        color: line.color,
        width: line.width ?? 4,
        selected: line.id === selectedId,
      },
    }));
  return { type: "FeatureCollection", features };
}

function uniquePointLayers(points: MapPoint[]): MapLayerId[] {
  return POINT_LAYERS.filter((layer) => points.some((point) => point.layer === layer));
}

function uniqueLineLayers(lines: MapLine[]): MapLayerId[] {
  return LINE_LAYERS.filter((layer) => lines.some((line) => line.layer === layer));
}

export function CityMap({
  points,
  lines = [],
  activeLayers,
  selectedId = null,
  onSelect,
  onMapClick,
  center = [90.3956, 23.7465],
  zoom = 11.6,
  mapStyle,
  userLocation = null,
  className,
  ariaLabel = "Interactive city map",
  fitOnDataChange = false,
  focusSelected = false,
  cooperativeGestures = false,
}: CityMapProps & { cooperativeGestures?: boolean }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const styleRef = useRef<MapStyleId>(mapStyle);
  const overlayReadyRef = useRef(false);
  const lastMoveCheckRef = useRef(0);

  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [overlayVersion, setOverlayVersion] = useState(0);

  const pointsRef = useRef(points);
  const linesRef = useRef(lines);
  const activeLayersRef = useRef(activeLayers);
  const selectedIdRef = useRef<string | null>(selectedId);
  const callbacksRef = useRef({ onSelect, onMapClick });
  const initialViewRef = useRef({ center, zoom });

  useEffect(() => {
    pointsRef.current = points;
    linesRef.current = lines;
  }, [points, lines]);

  useEffect(() => {
    activeLayersRef.current = activeLayers;
  }, [activeLayers]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    callbacksRef.current = { onSelect, onMapClick };
  }, [onSelect, onMapClick]);

  const clearOverlay = useCallback((map: MapLibreMap) => {
    const style = map.getStyle();
    const layers = style.layers ?? [];
    for (let index = layers.length - 1; index >= 0; index -= 1) {
      const layer = layers[index];
      if (layer && layer.id.startsWith("cp-") && map.getLayer(layer.id)) {
        map.removeLayer(layer.id);
      }
    }
    for (const id of Object.keys(style.sources ?? {})) {
      if (id.startsWith("cp-") && map.getSource(id)) map.removeSource(id);
    }
  }, []);

  const rebuildOverlay = useCallback(
    (map: MapLibreMap) => {
      clearOverlay(map);
      const allLines = linesRef.current;
      const allPoints = pointsRef.current;
      const currentActive = new Set(activeLayersRef.current);
      const currentSelected = selectedIdRef.current;

      // Sources and workers are created on demand for active layers only. A layer that is never
      // enabled costs no clustering worker or GeoJSON source.
      for (const layer of uniqueLineLayers(allLines).filter((item) => currentActive.has(item))) {
        const source = sourceIdForLines(layer);
        map.addSource(source, {
          type: "geojson",
          data: buildLineFeatures(allLines, layer, currentSelected),
        });
        const visibility = currentActive.has(layer) ? "visible" : "none";
        const base = {
          type: "line" as const,
          source,
          layout: { "line-cap": "round" as const, "line-join": "round" as const, visibility: visibility as "visible" | "none" },
        };
        map.addLayer({
          id: `cp-${layer}-casing`,
          ...base,
          paint: {
            "line-color": "#071213",
            "line-width": LINE_CASING_WIDTH,
            "line-opacity": 0.5,
          },
        } as unknown as AddLayerObject);
        map.addLayer({
          id: `cp-${layer}-line`,
          ...base,
          paint: {
            "line-color": ["get", "color"],
            "line-width": LINE_WIDTH,
            "line-opacity": 0.92,
          },
        } as unknown as AddLayerObject);
        map.addLayer({
          id: `cp-${layer}-highlight`,
          ...base,
          filter: ["==", ["get", "selected"], true],
          paint: {
            "line-color": "#F5B544",
            "line-width": ["+", ["get", "width"], 10],
            "line-opacity": 0.28,
            "line-blur": 2,
          },
        } as unknown as AddLayerObject);
      }

      for (const layer of uniquePointLayers(allPoints).filter((item) => currentActive.has(item))) {
        const source = sourceIdForPoints(layer);
        map.addSource(source, {
          type: "geojson",
          data: buildPointFeatures(allPoints, layer, currentSelected),
          cluster: true,
          clusterMaxZoom: 14,
          clusterRadius: 44,
        });
        const visibility = currentActive.has(layer) ? "visible" : "none";
        const clusterFilter = ["has", "point_count"];
        map.addLayer({
          id: `cp-${layer}-clusters`,
          type: "circle",
          source,
          filter: clusterFilter,
          layout: { visibility },
          paint: {
            "circle-color": "#F5B544",
            "circle-radius": ["step", ["get", "point_count"], 15, 10, 19, 30, 23],
            "circle-stroke-color": "#071213",
            "circle-stroke-width": 2,
            "circle-opacity": 0.96,
          },
        } as unknown as AddLayerObject);
        map.addLayer({
          id: `cp-${layer}-cluster-count`,
          type: "symbol",
          source,
          filter: clusterFilter,
          layout: {
            visibility,
            "text-field": ["to-string", ["get", "point_count"]],
            "text-font": ["Noto Sans Regular"],
            "text-size": 11,
            "text-allow-overlap": true,
          },
          paint: { "text-color": "#1C1304" },
        } as unknown as AddLayerObject);
        map.addLayer({
          id: `cp-${layer}-selected`,
          type: "circle",
          source,
          filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "selected"], true]],
          layout: { visibility },
          paint: {
            "circle-color": "rgba(0,0,0,0)",
            "circle-radius": ["+", ["get", "radius"], 8],
            "circle-stroke-color": "#F5B544",
            "circle-stroke-width": 2,
            "circle-stroke-opacity": 0.9,
          },
        } as unknown as AddLayerObject);
        map.addLayer({
          id: `cp-${layer}-points`,
          type: "circle",
          source,
          filter: ["!", ["has", "point_count"]],
          layout: { visibility },
          paint: {
            "circle-color": ["get", "color"],
            "circle-radius": POINT_RADIUS,
            "circle-stroke-color": POINT_STROKE_COLOR,
            "circle-stroke-width": POINT_STROKE_WIDTH,
            "circle-opacity": 0.95,
          },
        } as unknown as AddLayerObject);
      }
      overlayReadyRef.current = true;
    },
    [clearOverlay],
  );

  const interactiveLayerIds = useCallback((map: MapLibreMap): string[] => {
    const layers = map.getStyle().layers ?? [];
    return layers
      .map((layer) => layer.id)
      .filter(
        (id) =>
          id.endsWith("-clusters") ||
          id.endsWith("-points") ||
          id.endsWith("-line") ||
          id.endsWith("-highlight"),
      );
  }, []);

  const handleMapClick = useCallback(
    (event: MapMouseEvent) => {
      const map = mapRef.current;
      if (!map) return;
      const layers = interactiveLayerIds(map);
      if (layers.length === 0) {
        callbacksRef.current.onMapClick?.([event.lngLat.lng, event.lngLat.lat]);
        return;
      }
      const features = map.queryRenderedFeatures(event.point, { layers });
      if (features.length === 0) {
        callbacksRef.current.onMapClick?.([event.lngLat.lng, event.lngLat.lat]);
        return;
      }
      const clusterFeature = features.find(
        (feature) => feature.properties?.cluster_id !== undefined && feature.properties?.cluster_id !== null,
      );
      if (clusterFeature && clusterFeature.source) {
        const clusterId = clusterFeature.properties?.cluster_id;
        const source = map.getSource(String(clusterFeature.source));
        const geometry = clusterFeature.geometry;
        if (source && "getClusterExpansionZoom" in source && geometry.type === "Point") {
          const coordinates = geometry.coordinates as [number, number];
          void (source as GeoJSONSource)
            .getClusterExpansionZoom(Number(clusterId))
            .then((nextZoom) => {
              map.easeTo({
                center: coordinates,
                zoom: Math.min(17, nextZoom),
                duration: 480,
              });
            })
            .catch(() => undefined);
        }
        return;
      }
      const selectedFeature = features.find(
        (feature) => feature.properties?.id !== undefined && feature.properties?.layer !== undefined,
      );
      if (selectedFeature && selectedFeature.properties) {
        const id = String(selectedFeature.properties.id);
        const layer = String(selectedFeature.properties.layer) as MapLayerId;
        callbacksRef.current.onSelect?.(id, layer);
      }
    },
    [interactiveLayerIds],
  );

  const handleMouseMove = useCallback(
    (event: MapMouseEvent) => {
      const map = mapRef.current;
      if (!map) return;
      const now = performance.now();
      if (now - lastMoveCheckRef.current < 70) return;
      lastMoveCheckRef.current = now;
      const layers = interactiveLayerIds(map);
      const features = layers.length
        ? map.queryRenderedFeatures(event.point, { layers })
        : [];
      map.getCanvas().style.cursor = features.length > 0 ? "pointer" : "";
    },
    [interactiveLayerIds],
  );

  // Create the map once. Data and layer changes update sources rather than recreating it.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: getMapStyleUrl(styleRef.current),
        center: initialViewRef.current.center,
        zoom: initialViewRef.current.zoom,
        minZoom: 9,
        maxZoom: 18,
        cooperativeGestures,
        canvasContextAttributes: { antialias: true },
      });
    } catch (error) {
      console.error("MapLibre failed to initialize", error);
      queueMicrotask(() => setFailed(true));
      return;
    }

    mapRef.current = map;
    overlayReadyRef.current = false;

    const handleStyleLoad = () => {
      rebuildOverlay(map);
      setOverlayVersion((value) => value + 1);
    };
    const handleLoad = () => {
      setReady(true);
      rebuildOverlay(map);
      setOverlayVersion((value) => value + 1);
    };
    const handleContextLost = () => {
      setFailed(true);
    };

    map.on("style.load", handleStyleLoad);
    map.on("load", handleLoad);
    map.on("click", handleMapClick);
    map.on("mousemove", handleMouseMove);
    map.on("mouseout", () => {
      map.getCanvas().style.cursor = "";
    });
    map.on("webglcontextlost", handleContextLost);

    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      markerRef.current?.remove();
      markerRef.current = null;
      mapRef.current = null;
      overlayReadyRef.current = false;
      map.remove();
    };
  }, [cooperativeGestures, handleMapClick, handleMouseMove, rebuildOverlay]);

  // Restyle without recreating the map; overlay layers are re-attached on style.load.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleRef.current === mapStyle) return;
    overlayReadyRef.current = false;
    styleRef.current = mapStyle;
    map.setStyle(getMapStyleUrl(mapStyle));
  }, [mapStyle]);

  // Push data + selection changes into existing GeoJSON sources.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !overlayReadyRef.current) return;

    const activeSet = new Set(activeLayers);
    const missingSource =
      uniquePointLayers(points).some(
        (layer) => activeSet.has(layer) && !map.getSource(sourceIdForPoints(layer)),
      ) ||
      uniqueLineLayers(lines).some(
        (layer) => activeSet.has(layer) && !map.getSource(sourceIdForLines(layer)),
      );

    if (missingSource) {
      rebuildOverlay(map);
      return;
    }

    for (const layer of POINT_LAYERS) {
      const source = map.getSource(sourceIdForPoints(layer));
      if (source && "setData" in source) {
        (source as GeoJSONSource).setData(buildPointFeatures(points, layer, selectedId));
      }
    }
    for (const layer of LINE_LAYERS) {
      const source = map.getSource(sourceIdForLines(layer));
      if (source && "setData" in source) {
        (source as GeoJSONSource).setData(buildLineFeatures(lines, layer, selectedId));
      }
    }

    const active = new Set(activeLayers);
    for (const layer of [...POINT_LAYERS, ...LINE_LAYERS]) {
      const ids = POINT_LAYERS.includes(layer) ? pointLayerIds(layer) : lineLayerIds(layer);
      for (const id of ids) {
        if (map.getLayer(id)) {
          map.setLayoutProperty(id, "visibility", active.has(layer) ? "visible" : "none");
        }
      }
    }
  }, [activeLayers, lines, points, rebuildOverlay, selectedId]);

  // Fit to visible data when asked (nearby results, search result focus).
  useEffect(() => {
    if (!fitOnDataChange || overlayReadyRef.current === false) return;
    const map = mapRef.current;
    if (!map) return;
    const active = new Set(activeLayers);
    const visiblePoints = points.filter(
      (point) => point.layer !== "traffic" && point.layer !== "busRoutes" && active.has(point.layer),
    );
    const visibleLines = lines.filter((line) => active.has(line.layer));
    const coordinates: Coordinates[] = [
      ...visiblePoints.map((point) => point.coordinates),
      ...visibleLines.flatMap((line) => line.coordinates),
    ];
    if (coordinates.length === 0) return;
    if (coordinates.length === 1) {
      const only = coordinates[0];
      if (only) map.easeTo({ center: only, zoom: 14, duration: 500 });
      return;
    }
    const bounds = coordinates.reduce(
      (acc, coordinate) => acc.extend(coordinate),
      new LngLatBounds(coordinates[0], coordinates[0]),
    );
    map.fitBounds(bounds, { padding: 56, maxZoom: 14.5, duration: 500 });
  }, [activeLayers, fitOnDataChange, lines, overlayVersion, points]);

  // Bring a newly selected item into view.
  useEffect(() => {
    if (!focusSelected || !selectedId) return;
    const map = mapRef.current;
    if (!map || !overlayReadyRef.current) return;
    const active = new Set(activeLayers);
    const point = points.find((item) => item.id === selectedId && active.has(item.layer));
    if (point) {
      map.easeTo({
        center: point.coordinates,
        zoom: Math.max(map.getZoom(), 13.5),
        duration: 600,
      });
      return;
    }
    const line = lines.find((item) => item.id === selectedId && active.has(item.layer));
    if (line && line.coordinates.length > 1) {
      const first = line.coordinates[0];
      if (!first) return;
      const bounds = line.coordinates.reduce(
        (acc, coordinate) => acc.extend(coordinate),
        new LngLatBounds(first, first),
      );
      map.fitBounds(bounds, { padding: 72, maxZoom: 14, duration: 600 });
    }
  }, [activeLayers, focusSelected, lines, overlayVersion, points, selectedId]);

  // User location marker is a DOM marker so it never interferes with layer source updates.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markerRef.current?.remove();
    markerRef.current = null;
    if (!userLocation) return;
    const element = document.createElement("div");
    element.className = "cp-user-marker";
    element.setAttribute("aria-hidden", "true");
    const marker = new Marker({ element, anchor: "center" })
      .setLngLat(userLocation)
      .addTo(map);
    markerRef.current = marker;
    return () => {
      marker.remove();
      if (markerRef.current === marker) markerRef.current = null;
    };
  }, [userLocation]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userLocation) return;
    map.easeTo({
      center: userLocation,
      zoom: Math.max(map.getZoom(), 13.5),
      duration: 650,
    });
  }, [userLocation]);

  const fitVisibleData = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const active = new Set(activeLayersRef.current);
    const visiblePoints = pointsRef.current.filter((point) => active.has(point.layer));
    const visibleLines = linesRef.current.filter((line) => active.has(line.layer));
    const coordinates: Coordinates[] = [
      ...visiblePoints.map((point) => point.coordinates),
      ...visibleLines.flatMap((line) => line.coordinates),
    ];
    if (coordinates.length === 0) return;
    if (coordinates.length === 1) {
      const only = coordinates[0];
      if (only) map.easeTo({ center: only, zoom: 14, duration: 450 });
      return;
    }
    const bounds = coordinates.reduce(
      (acc, coordinate) => acc.extend(coordinate),
      new LngLatBounds(coordinates[0], coordinates[0]),
    );
    map.fitBounds(bounds, { padding: 56, maxZoom: 14.5, duration: 450 });
  }, []);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={ariaLabel}
        className={cn(
          "map-surface flex h-full min-h-64 w-full flex-col items-center justify-center gap-3 rounded-[inherit] p-6 text-center",
          className,
        )}
      >
        <span className="flex size-12 items-center justify-center rounded-2xl bg-surface-2 text-muted">
          <MapPinned aria-hidden="true" className="size-5" />
        </span>
        <div>
          <p className="font-display text-base font-semibold text-ink">Interactive map unavailable</p>
          <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted">
            This browser could not start WebGL2, or the graphics context was lost. The list view on
            this page carries the same information.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn("map-surface relative h-full w-full overflow-hidden rounded-[inherit]", className)}
      role="application"
      aria-label={ariaLabel}
    >
      <div ref={containerRef} className="h-full w-full" />

      {!ready ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-line bg-surface/90 px-3.5 py-2 text-xs font-medium text-muted shadow-[var(--shadow-1)] backdrop-blur">
          <span className="size-2 animate-pulse rounded-full bg-accent" aria-hidden="true" />
          Loading map…
        </div>
      ) : null}

      <div className="absolute top-3 right-3 z-10 flex flex-col gap-1 rounded-xl border border-line bg-surface/92 p-1 shadow-[var(--shadow-1)] backdrop-blur">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          aria-label="Zoom in"
          title="Zoom in"
          className="flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <Plus aria-hidden="true" className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          aria-label="Zoom out"
          title="Zoom out"
          className="flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <Minus aria-hidden="true" className="size-4" />
        </button>
        <button
          type="button"
          onClick={fitVisibleData}
          aria-label="Fit visible map data"
          title="Fit visible data"
          className="flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <LocateFixed aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}
