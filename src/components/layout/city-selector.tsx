"use client";

import { useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Building2, Check, ChevronDown, MapPin } from "lucide-react";
import { cities, upcomingCities } from "@/data/cities";
import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";

export function CitySelector({ compact = false }: { compact?: boolean }) {
  const { t, language } = useTranslation();
  const defaultCityId = useAppStore((state) => state.defaultCityId);
  const [open, setOpen] = useState(false);
  const city = cities[defaultCityId];
  const cityName = language === "bn" ? city.nameBn : city.name;
  const countryName = language === "bn" ? city.countryBn : city.country;

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 text-sm font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface-3",
            compact && "h-11 px-2.5",
          )}
        >
          <span className="sr-only">{t("shell.city")}: </span>
          <MapPin aria-hidden="true" className="size-4 text-accent" />
          <span>{cityName}</span>
          {!compact && (
            <span className="hidden text-xs font-normal text-muted xl:inline">{countryName}</span>
          )}
          <ChevronDown aria-hidden="true" className="size-3.5 text-muted" />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={8}
          className="z-[60] w-72 rounded-2xl border border-line-strong bg-surface p-2 text-ink shadow-[var(--shadow-2)]"
        >
          <div className="flex items-center justify-between px-2.5 pt-1.5 pb-2">
            <p className="text-[12px] font-medium text-muted">{t("shell.cityHint")}</p>
            <Building2 aria-hidden="true" className="size-4 text-faint" />
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-3 rounded-xl bg-accent-soft px-3 py-2.5 text-left"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-ink">
              <MapPin aria-hidden="true" className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">
                {language === "bn" ? city.nameBn : city.name}
              </span>
              <span className="block text-xs text-muted">{city.regionLabel}</span>
            </span>
            <Check aria-hidden="true" className="size-4 text-accent" />
          </button>
          <div className="my-2 border-t border-line" />
          <p className="px-2.5 pb-1.5 text-[11px] text-faint">{t("shell.comingSoon")}</p>
          {upcomingCities.map((item) => (
            <div
              key={item.id}
              aria-disabled="true"
              className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-muted opacity-70"
            >
              <span>{language === "bn" ? item.nameBn : item.name}</span>
              <span className="rounded-full border border-line px-2 py-0.5 text-[10px]">
                {t("shell.comingSoon")}
              </span>
            </div>
          ))}
          <p className="mt-2 border-t border-line px-2.5 pt-2 text-[11px] leading-relaxed text-faint">
            City settings (centre, timezone, datasets) live in one configuration file, ready for new cities.
          </p>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
