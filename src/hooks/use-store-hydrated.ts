"use client";

import { useSyncExternalStore } from "react";
import { useAppStore } from "@/store/app-store";

/** Tracks completion of the persisted Zustand store rehydration. */
export function useStoreHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useAppStore.persist.onFinishHydration(onChange),
    () => useAppStore.persist.hasHydrated(),
    () => false,
  );
}
