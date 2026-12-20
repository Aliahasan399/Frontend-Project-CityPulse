import type { MapLayerId } from "@/types/domain";

export interface MapLayerMeta {
  id: MapLayerId;
  labelKey:
    | "layer.traffic"
    | "layer.metro"
    | "layer.busStops"
    | "layer.busRoutes"
    | "layer.airStations"
    | "layer.incidents"
    | "layer.roadworks"
    | "layer.services"
    | "layer.saved"
    | "layer.places";
  descriptionKey:
    | "layerDesc.traffic"
    | "layerDesc.metro"
    | "layerDesc.busStops"
    | "layerDesc.busRoutes"
    | "layerDesc.airStations"
    | "layerDesc.incidents"
    | "layerDesc.roadworks"
    | "layerDesc.services"
    | "layerDesc.saved"
    | "layerDesc.places";
  color: string;
  demoOnly: boolean;
  kind: "lines" | "points";
}

export const MAP_LAYERS: MapLayerMeta[] = [
  {
    id: "traffic",
    labelKey: "layer.traffic",
    descriptionKey: "layerDesc.traffic",
    color: "#FF7B7B",
    demoOnly: true,
    kind: "lines",
  },
  {
    id: "metro",
    labelKey: "layer.metro",
    descriptionKey: "layerDesc.metro",
    color: "#2BB3A3",
    demoOnly: true,
    kind: "points",
  },
  {
    id: "busStops",
    labelKey: "layer.busStops",
    descriptionKey: "layerDesc.busStops",
    color: "#F5B544",
    demoOnly: true,
    kind: "points",
  },
  {
    id: "busRoutes",
    labelKey: "layer.busRoutes",
    descriptionKey: "layerDesc.busRoutes",
    color: "#E78A4E",
    demoOnly: true,
    kind: "lines",
  },
  {
    id: "airStations",
    labelKey: "layer.airStations",
    descriptionKey: "layerDesc.airStations",
    color: "#58D3A0",
    demoOnly: true,
    kind: "points",
  },
  {
    id: "incidents",
    labelKey: "layer.incidents",
    descriptionKey: "layerDesc.incidents",
    color: "#FF7B7B",
    demoOnly: true,
    kind: "points",
  },
  {
    id: "roadworks",
    labelKey: "layer.roadworks",
    descriptionKey: "layerDesc.roadworks",
    color: "#FFA24C",
    demoOnly: true,
    kind: "points",
  },
  {
    id: "services",
    labelKey: "layer.services",
    descriptionKey: "layerDesc.services",
    color: "#77B9FF",
    demoOnly: true,
    kind: "points",
  },
  {
    id: "saved",
    labelKey: "layer.saved",
    descriptionKey: "layerDesc.saved",
    color: "#C792EA",
    demoOnly: false,
    kind: "points",
  },
  {
    id: "places",
    labelKey: "layer.places",
    descriptionKey: "layerDesc.places",
    color: "#8FD3C8",
    demoOnly: false,
    kind: "points",
  },
];

export const MAP_LAYER_BY_ID: Record<MapLayerId, MapLayerMeta> = Object.fromEntries(
  MAP_LAYERS.map((layer) => [layer.id, layer]),
) as Record<MapLayerId, MapLayerMeta>;

export const LIVE_SAFE_LAYERS: MapLayerId[] = ["saved", "places", "services", "incidents", "roadworks"];
