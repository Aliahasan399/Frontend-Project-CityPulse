export const MAP_STYLES = {
  liberty: {
    url: "https://tiles.openfreemap.org/styles/liberty",
    attribution: "OpenFreeMap · OpenStreetMap",
  },
  dark: {
    url: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
    attribution: "CARTO · OpenStreetMap",
  },
  voyager: {
    url: "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
    attribution: "CARTO · OpenStreetMap",
  },
} as const;

export const DEFAULT_MAP_STYLE = "liberty" as const;

export function getMapStyleUrl(styleId: keyof typeof MAP_STYLES): string {
  if (styleId === "liberty" && process.env.NEXT_PUBLIC_MAP_STYLE_URL) {
    return process.env.NEXT_PUBLIC_MAP_STYLE_URL;
  }
  return MAP_STYLES[styleId].url;
}

/**
 * MapLibre GL JS 6 requires a bundler-provided worker URL. Kept in one constant
 * so tests can assert the pattern without importing the browser-only module.
 */
export const MAPLIBRE_WORKER_EXPRESSION =
  "maplibre-gl/dist/maplibre-gl-worker.mjs";
