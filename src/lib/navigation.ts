import type { DashboardWidgetId, MapLayerId } from "@/types/domain";
import type { TranslationKey } from "@/i18n/dictionaries";

export interface NavItem {
  href: string;
  labelKey: TranslationKey;
  icon: string;
  descriptionKey: TranslationKey;
}

export const CITY_NAV: NavItem[] = [
  { href: "/", labelKey: "nav.dashboard", icon: "LayoutDashboard", descriptionKey: "navDesc.dashboard" },
  { href: "/explore", labelKey: "nav.explore", icon: "Map", descriptionKey: "navDesc.explore" },
  { href: "/journeys", labelKey: "nav.journeys", icon: "Route", descriptionKey: "navDesc.journeys" },
  { href: "/nearby", labelKey: "nav.nearby", icon: "MapPin", descriptionKey: "navDesc.nearby" },
  { href: "/transit", labelKey: "nav.transit", icon: "TrainFront", descriptionKey: "navDesc.transit" },
  { href: "/traffic", labelKey: "nav.traffic", icon: "Gauge", descriptionKey: "navDesc.traffic" },
  { href: "/environment", labelKey: "nav.environment", icon: "Wind", descriptionKey: "navDesc.environment" },
  { href: "/weather", labelKey: "nav.weather", icon: "CloudSun", descriptionKey: "navDesc.weather" },
  { href: "/alerts", labelKey: "nav.alerts", icon: "Siren", descriptionKey: "navDesc.alerts" },
];

export const WORKSPACE_NAV: NavItem[] = [
  { href: "/analytics", labelKey: "nav.analytics", icon: "ChartNoAxesCombined", descriptionKey: "navDesc.analytics" },
  { href: "/my-city", labelKey: "nav.myCity", icon: "Bookmark", descriptionKey: "navDesc.myCity" },
  { href: "/sources", labelKey: "nav.sources", icon: "Database", descriptionKey: "navDesc.sources" },
  { href: "/settings", labelKey: "nav.settings", icon: "Settings", descriptionKey: "navDesc.settings" },
  { href: "/about", labelKey: "nav.about", icon: "Info", descriptionKey: "navDesc.about" },
];

export interface MobileNavItem {
  href: string;
  labelKey: TranslationKey;
  icon: string;
}

export const MOBILE_PRIMARY_NAV: MobileNavItem[] = [
  { href: "/", labelKey: "nav.dashboard", icon: "LayoutDashboard" },
  { href: "/explore", labelKey: "nav.explore", icon: "Map" },
  { href: "/journeys", labelKey: "nav.journeys", icon: "Route" },
  { href: "/alerts", labelKey: "nav.alerts", icon: "Siren" },
];

export const ALL_NAV = [...CITY_NAV, ...WORKSPACE_NAV];

export const DASHBOARD_WIDGET_IDS: DashboardWidgetId[] = [
  "map",
  "alerts",
  "air",
  "weather",
  "travel",
  "transit",
  "commute",
  "nearby",
];

export const DEFAULT_DASHBOARD_WIDGETS = DASHBOARD_WIDGET_IDS.map((id) => ({
  id,
  visible: true,
}));

export const DEFAULT_MAP_LAYERS: MapLayerId[] = ["traffic", "metro", "incidents", "places"];
export const DEMO_MAP_LAYERS: MapLayerId[] = DEFAULT_MAP_LAYERS;

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
