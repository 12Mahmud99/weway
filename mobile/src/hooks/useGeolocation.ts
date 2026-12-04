import { useCallback, useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import { Platform } from "react-native";
import type { Coordinates } from "../types";
import { startBackgroundLocationUpdates, stopBackgroundLocationUpdates } from "../services/backgroundLocation";

export interface GeolocationOptions {
  onLocation: (coords: Coordinates) => void;
  onError: (message: string) => void;
  enableBackground?: boolean;
}

export function useGeolocation({
  onLocation,
  onError,
  enableBackground = true,
}: GeolocationOptions) {
  const [permission, setPermission] = useState<Location.PermissionStatus | null>(null);
  const watchIdRef = useRef<Location.LocationSubscription | null>(null);
  const enabledRef = useRef(true);

  useEffect(() => {
    enabledRef.current = true;
    let cancelled = false;

    async function requestPermissions() {
      const { status: fg } = await Location.requestForegroundPermissionsAsync();
      setPermission(fg);
      if (fg !== "granted") {
        onError("Location permission denied");
        return;
      }
      if (enableBackground && Platform.OS !== "web") {
        const { status: bg } = await Location.requestBackgroundPermissionsAsync();
        if (bg === "granted") {
          await startBackgroundLocationUpdates();
        }
      }
    }

    void requestPermissions();

    return () => {
      enabledRef.current = false;
      cancelled = true;
      if (watchIdRef.current) {
        watchIdRef.current.remove();
      }
      if (enableBackground) {
        void stopBackgroundLocationUpdates();
      }
    };
  }, [onError, enableBackground]);

  const locateMe = useCallback(async () => {
    if (!enabledRef.current) return;
    try {
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      onLocation({
        longitude: loc.coords.longitude,
        latitude: loc.coords.latitude,
      });
    } catch (err) {
      onError("Failed to get current location");
    }
  }, [onLocation, onError]);

  const startWatching = useCallback(async () => {
    if (!enabledRef.current || watchIdRef.current) return;
    watchIdRef.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        distanceInterval: 10,
        timeInterval: 2000,
      },
      (loc) => {
        if (!enabledRef.current) return;
        onLocation({
          longitude: loc.coords.longitude,
          latitude: loc.coords.latitude,
        });
      },
    );
  }, [onLocation]);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current) {
      watchIdRef.current.remove();
      watchIdRef.current = null;
    }
  }, []);

  return { locateMe, startWatching, stopWatching, permission };
}