"use client";

import { useCallback, useState } from "react";
import type { Coordinates } from "@/types/domain";

export type GeolocationStatus = "idle" | "locating" | "granted" | "denied" | "unavailable" | "error";

export function useGeolocation() {
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [status, setStatus] = useState<GeolocationStatus>("idle");
  const [message, setMessage] = useState<string | null>(null);

  const requestLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setStatus("unavailable");
      setMessage("This browser does not support location access. Search for a place instead.");
      return;
    }
    setStatus("locating");
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates([position.coords.longitude, position.coords.latitude]);
        setStatus("granted");
        setMessage(null);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setStatus("denied");
          setMessage("Location permission was denied. You can still search or browse manually.");
        } else if (error.code === error.TIMEOUT) {
          setStatus("error");
          setMessage("Location took too long to respond. Try again or search manually.");
        } else {
          setStatus("error");
          setMessage("Your location is unavailable right now. Search for a place or try again.");
        }
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    );
  }, []);

  const clearLocation = useCallback(() => {
    setCoordinates(null);
    setStatus("idle");
    setMessage(null);
  }, []);

  return { coordinates, status, message, requestLocation, clearLocation };
}
