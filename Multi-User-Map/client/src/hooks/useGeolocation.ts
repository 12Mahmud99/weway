import { useCallback } from "react";

interface GeolocationOptions {
  onLocation: (coords: {
    longitude: number;
    latitude: number;
    heading: number;
  }) => void;
  onError?: (message: string) => void;
}

export function useGeolocation({ onLocation, onError }: GeolocationOptions) {
  return useCallback(
    () => {
      if (!window.isSecureContext) {
        onError?.(
          "Location requires a secure (HTTPS) connection. Tap the map or enter coordinates instead.",
        );
        return;
      }

      if (!("geolocation" in navigator)) {
        onError?.("Geolocation is not supported by this browser.");
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          onLocation({
            longitude: position.coords.longitude,
            latitude: position.coords.latitude,
            heading: position.coords.heading ?? 0,
          });
        },
        (error) => {
          const messages: Record<number, string> = {
            1: "Location permission denied. Enable it in your browser settings.",
            2: "Your location is currently unavailable.",
            3: "Location request timed out. Please try again.",
          };
          onError?.(
            messages[error.code] ??
              error.message ??
              "Unable to retrieve your location.",
          );
        },
        { enableHighAccuracy: true, timeout: 25_000, maximumAge: 60_000 },
      );
    },
    [onLocation, onError],
  );
}