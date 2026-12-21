"use client";

import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { ToastProvider } from "@/components/ui/toast";
import { AppShell } from "@/components/layout/app-shell";
import { useSystemPrefersDark } from "@/hooks/use-system-theme";
import { applyDocumentPreferences, resolveTheme } from "@/lib/theme";
import { useAppStore } from "@/store/app-store";
import { withBasePath } from "@/lib/deployment";
import type { ReactNode } from "react";

function PreferenceSync() {
  const theme = useAppStore((state) => state.theme);
  const language = useAppStore((state) => state.language);
  const reducedMotion = useAppStore((state) => state.reducedMotion);
  const systemDark = useSystemPrefersDark();

  useEffect(() => {
    void useAppStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    applyDocumentPreferences({
      theme: resolveTheme(theme, systemDark),
      language,
      reducedMotion,
    });
  }, [theme, language, reducedMotion, systemDark]);

  return null;
}

function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    const register = () => {
      const swUrl = withBasePath("/sw.js");
      const scope = withBasePath("/");
      navigator.serviceWorker.register(swUrl, { scope }).catch(() => {
        // Offline support is progressive enhancement; the app remains usable.
      });
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);
  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000,
            gcTime: 30 * 60 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
            refetchIntervalInBackground: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipPrimitive.Provider delayDuration={220} skipDelayDuration={120}>
        <ToastProvider>
          <PreferenceSync />
          <ServiceWorkerRegister />
          <AppShell>{children}</AppShell>
        </ToastProvider>
      </TooltipPrimitive.Provider>
    </QueryClientProvider>
  );
}
