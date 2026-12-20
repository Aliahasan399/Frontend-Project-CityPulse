import type { ComponentType, SVGProps } from "react";
import {
  Bookmark,
  ChartNoAxesCombined,
  CloudSun,
  Database,
  Gauge,
  Info,
  LayoutDashboard,
  Map,
  MapPin,
  Route,
  Settings,
  Siren,
  TrainFront,
  Wind,
} from "lucide-react";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

const ICONS: Record<string, IconComponent> = {
  LayoutDashboard,
  Map,
  Route,
  MapPin,
  TrainFront,
  Gauge,
  Wind,
  CloudSun,
  Siren,
  ChartNoAxesCombined,
  Bookmark,
  Database,
  Settings,
  Info,
};

export function NavIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICONS[name] ?? LayoutDashboard;
  return <Icon aria-hidden="true" className={className} />;
}
