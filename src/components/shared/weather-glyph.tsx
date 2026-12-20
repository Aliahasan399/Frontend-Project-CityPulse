import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
  type LucideProps,
} from "lucide-react";
import { getWeatherConditionInfo } from "@/lib/weather";
import type { WeatherCondition } from "@/types/domain";

export function WeatherGlyph({
  condition,
  className,
  ...props
}: { condition: WeatherCondition; className?: string } & LucideProps) {
  const icon = getWeatherConditionInfo(condition).icon;
  const Icon =
    icon === "sun"
      ? Sun
      : icon === "cloud-sun"
        ? CloudSun
        : icon === "cloud"
          ? Cloud
          : icon === "fog"
            ? CloudFog
            : icon === "drizzle"
              ? CloudDrizzle
              : icon === "rain"
                ? CloudRain
                : icon === "heavy-rain"
                  ? CloudRain
                  : icon === "snow"
                    ? CloudSnow
                    : CloudLightning;
  return <Icon aria-hidden="true" className={className} {...props} />;
}
