"use client";

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Clock3,
  CornerDownLeft,
  LoaderCircle,
  MapPin,
  Search,
  Siren,
  TrainFront,
  X,
} from "lucide-react";
import { Modal } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { NavIcon } from "@/components/layout/nav-icon";
import { ALL_NAV } from "@/lib/navigation";
import {
  buildLocalSearchEntries,
  filterSearchEntries,
  groupSearchEntries,
  type SearchEntry,
} from "@/lib/search-index";
import { searchOpenStreetMap, type ExternalPlaceResult } from "@/lib/providers/geocoding";
import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";

const GROUP_LABEL_KEYS = {
  place: "shell.searchLocal",
  transit: "nav.transit",
  alert: "nav.alerts",
  section: "nav.moreTitle",
} as const;

export function GlobalSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const dataMode = useAppStore((state) => state.dataMode);
  const recentSearches = useAppStore((state) => state.recentSearches);
  const addRecentSearch = useAppStore((state) => state.addRecentSearch);
  const addRecentLocation = useAppStore((state) => state.addRecentLocation);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [externalResults, setExternalResults] = useState<ExternalPlaceResult[]>([]);
  const [externalState, setExternalState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const resetSearch = useCallback(() => {
    abortRef.current?.abort();
    setQuery("");
    setExternalResults([]);
    setExternalState("idle");
  }, []);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) resetSearch();
      onOpenChange(next);
    },
    [onOpenChange, resetSearch],
  );

  const localEntries = useMemo(() => buildLocalSearchEntries(dataMode), [dataMode]);
  const sectionEntries = useMemo<SearchEntry[]>(
    () =>
      ALL_NAV.map((item) => ({
        id: `section-${item.href}`,
        label: t(item.labelKey),
        subtitle: t(item.descriptionKey),
        href: item.href,
        group: "section",
        keywords: `${t(item.labelKey)} ${t(item.descriptionKey)} ${item.href}`,
      })),
    [t],
  );

  const localMatches = useMemo(() => {
    const content = filterSearchEntries(localEntries, deferredQuery);
    const sections = filterSearchEntries(sectionEntries, deferredQuery);
    return [...content, ...sections].slice(0, 10);
  }, [deferredQuery, localEntries, sectionEntries]);

  const grouped = useMemo(() => groupSearchEntries(localMatches), [localMatches]);
  const trimmedQuery = query.trim();

  function goToEntry(entry: SearchEntry) {
    addRecentSearch({
      id: entry.id,
      label: entry.label,
      subtitle: entry.subtitle,
      href: entry.href,
      query: trimmedQuery || undefined,
      coordinates: entry.coordinates,
    });
    if (entry.coordinates && entry.area) {
      addRecentLocation({
        id: entry.id,
        name: entry.label,
        area: entry.area,
        coordinates: entry.coordinates,
      });
    }
    handleOpenChange(false);
    router.push(entry.href);
  }

  const runExternalSearch = useCallback(
    async (rawQuery: string) => {
      const q = rawQuery.trim();
      if (q.length < 2) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setExternalState("loading");
      setExternalResults([]);
      try {
        const results = await searchOpenStreetMap(q, controller.signal);
        if (controller.signal.aborted) return;
        setExternalResults(results);
        setExternalState("done");
      } catch (error) {
        if (controller.signal.aborted) return;
        setExternalState("error");
        void error;
      }
    },
    [],
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (trimmedQuery.length < 2 || externalState === "loading") return;
    void runExternalSearch(trimmedQuery);
  }

  function chooseExternal(result: ExternalPlaceResult) {
    const [lng, lat] = result.coordinates;
    const href = `/explore?lat=${lat}&lng=${lng}&label=${encodeURIComponent(result.name)}&area=${encodeURIComponent(result.area)}&kind=external`;
    addRecentSearch({
      id: `external-${result.id}`,
      label: result.name,
      subtitle: result.label,
      href,
      query: trimmedQuery,
      coordinates: result.coordinates,
    });
    addRecentLocation({
      id: `external-${result.id}`,
      name: result.name,
      area: result.area,
      coordinates: result.coordinates,
    });
    handleOpenChange(false);
    router.push(href);
  }

  function selectRecent(href: string) {
    handleOpenChange(false);
    router.push(href);
  }

  const groupOrder: Array<keyof typeof grouped> = ["place", "transit", "alert", "section"];

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title={t("shell.searchKicker")}
      description={t("shell.searchHint")}
      className="max-w-2xl"
      closeLabel={t("common.close")}
    >
      <form onSubmit={handleSubmit} role="search" className="space-y-4">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted"
          />
          <input
            ref={inputRef}
            autoFocus
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (externalState !== "idle") {
                setExternalState("idle");
                setExternalResults([]);
              }
            }}
            placeholder={t("shell.searchPlaceholder")}
            aria-label={t("shell.searchLabel")}
            autoComplete="off"
            spellCheck={false}
            className="h-12 w-full rounded-2xl border border-line-strong bg-surface-2 pr-4 pl-11 text-[15px] text-ink placeholder:text-faint focus:border-accent focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setExternalState("idle");
                setExternalResults([]);
                inputRef.current?.focus();
              }}
              aria-label={t("common.clear")}
              className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-surface-3 hover:text-ink"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </div>

        {trimmedQuery.length >= 2 ? (
          <button
            type="submit"
            disabled={externalState === "loading"}
            className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface-2 px-3.5 py-3 text-left text-sm transition-colors hover:border-accent/40 hover:bg-accent-soft disabled:opacity-60"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
              {externalState === "loading" ? (
                <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <MapPin aria-hidden="true" className="size-4" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-ink">
                {externalState === "loading"
                  ? t("shell.searching")
                  : t("shell.searchOpenStreetMap", { query: trimmedQuery })}
              </span>
              <span className="mt-0.5 block text-xs text-muted">{t("shell.searchExternalHint")}</span>
            </span>
            <CornerDownLeft aria-hidden="true" className="size-4 shrink-0 text-muted" />
          </button>
        ) : null}

        {externalState === "error" ? (
          <p role="alert" className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger">
            {t("shell.searchFailed")}
          </p>
        ) : null}

        {externalState === "done" ? (
          <section aria-label="OpenStreetMap results">
            <p className="mb-1.5 px-1 text-[11px] font-semibold tracking-wide text-muted uppercase">
              OpenStreetMap
            </p>
            {externalResults.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-3.5 py-3 text-sm text-muted">
                No OpenStreetMap match in Dhaka for “{trimmedQuery}”.
              </p>
            ) : (
              <ul className="space-y-0.5">
                {externalResults.map((result) => (
                  <li key={result.id}>
                    <button
                      type="button"
                      onClick={() => chooseExternal(result)}
                      className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-2"
                    >
                      <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-teal" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-ink">{result.name}</span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-muted">{result.label}</span>
                      </span>
                      <ArrowUpRight aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-faint" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        {!trimmedQuery && recentSearches.length > 0 ? (
          <section aria-label={t("shell.searchRecent")}>
            <p className="mb-1.5 px-1 text-[11px] font-semibold tracking-wide text-muted uppercase">
              {t("shell.searchRecent")}
            </p>
            <ul className="space-y-0.5">
              {recentSearches.slice(0, 4).map((item) => (
                <li key={`${item.id}-${item.at}`}>
                  <button
                    type="button"
                    onClick={() => selectRecent(item.href)}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-surface-2"
                  >
                    <Clock3 aria-hidden="true" className="size-4 shrink-0 text-faint" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{item.label}</span>
                      {item.subtitle ? (
                        <span className="block truncate text-xs text-muted">{item.subtitle}</span>
                      ) : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {trimmedQuery ? (
          localMatches.length > 0 ? (
            <div className="max-h-[42dvh] space-y-4 overflow-y-auto pr-1">
              {groupOrder.map((group) => {
                const items = grouped[group];
                if (items.length === 0) return null;
                return (
                  <section key={group} aria-label={t(GROUP_LABEL_KEYS[group])}>
                    <p className="mb-1.5 px-1 text-[11px] font-semibold tracking-wide text-muted uppercase">
                      {t(GROUP_LABEL_KEYS[group])}
                    </p>
                    <ul className="space-y-0.5">
                      {items.map((entry) => (
                        <li key={entry.id}>
                          <button
                            type="button"
                            onClick={() => goToEntry(entry)}
                            className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-2"
                          >
                            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-3 text-muted">
                              {entry.group === "place" ? (
                                <MapPin aria-hidden="true" className="size-4" />
                              ) : entry.group === "transit" ? (
                                <TrainFront aria-hidden="true" className="size-4" />
                              ) : entry.group === "alert" ? (
                                <Siren aria-hidden="true" className="size-4" />
                              ) : (
                                <NavIcon
                                  name={ALL_NAV.find((nav) => nav.href === entry.href)?.icon ?? "Info"}
                                  className="size-4"
                                />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-medium text-ink">{entry.label}</span>
                              <span className="mt-0.5 block text-xs text-muted">{entry.subtitle}</span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          ) : (
            <div
              className={cn(
                "rounded-xl border border-dashed border-line px-4 py-5 text-center text-sm leading-relaxed text-muted",
              )}
            >
              {t("shell.searchEmpty")}
            </div>
          )
        ) : (
          <div>
            <p className="mb-1.5 px-1 text-[11px] font-semibold tracking-wide text-muted uppercase">
              {t("nav.moreTitle")}
            </p>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {sectionEntries.slice(0, 6).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => goToEntry({ ...entry, keywords: entry.keywords })}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-ink transition-colors hover:bg-surface-2"
                >
                  <NavIcon
                    name={ALL_NAV.find((nav) => nav.href === entry.href)?.icon ?? "Info"}
                    className="size-4 text-muted"
                  />
                  <span className="truncate">{entry.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="flex items-center justify-between gap-2 border-t border-line pt-3 text-[11px] text-faint">
          <span>CityPulse · Dhaka</span>
          <Button variant="ghost" size="sm" onClick={() => handleOpenChange(false)}>
            {t("common.close")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
