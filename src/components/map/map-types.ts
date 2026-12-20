import type { Coordinates, MapLayerId, MapStyleId } from "@/types/domain";

export interface MapPoint {
  id: string;
  layer: MapLayerId;
  coordinates: Coordinates;
  title: string;
  subtitle?: string;
  color: string;
  radius?: number;
  category?: string;
  meta?: string;
}

export interface MapLine {
  id: string;
  layer: MapLayerId;
  coordinates: Coordinates[];
  color: string;
  width?: number;
  title: string;
  subtitle?: string;
}

export interface CityMapProps {
  points: MapPoint[];
  lines?: MapLine[];
  activeLayers: MapLayerId[];
  selectedId?: string | null;
  onSelect?: (id: string, layer: MapLayerId) => void;
  onMapClick?: (coordinates: Coordinates) => void;
  center?: Coordinates;
  zoom?: number;
  mapStyle: MapStyleId;
  userLocation?: Coordinates | null;
  className?: string;
  ariaLabel?: string;
  fitOnDataChange?: boolean;
  focusSelected?: boolean;
}
