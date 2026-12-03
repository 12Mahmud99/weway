const VITE = import.meta.env;

export const config = {
  appName:
    VITE.VITE_APP_NAME ?? VITE.REACT_APP_APP_NAME ?? "Multi-User Map",
  appNameShort:
    VITE.VITE_APP_NAME_SHORT ?? VITE.REACT_APP_APP_NAME_SHORT ?? "Map",
  serverUrl:
    VITE.VITE_SERVER_URL ?? VITE.REACT_APP_SERVER_URL ??
    `${window.location.protocol}//${window.location.hostname}:4000`,
  mapboxToken:
    VITE.VITE_MAPBOX_TOKEN ?? VITE.REACT_APP_MAPBOX_TOKEN ?? "",
  primaryColor:
    VITE.VITE_PRIMARY_COLOR ?? VITE.REACT_APP_PRIMARY_COLOR ?? "#6366f1",
  secondaryColor:
    VITE.VITE_SECONDARY_COLOR ?? VITE.REACT_APP_SECONDARY_COLOR ?? "#f472b6",
  authStorageKey:
    VITE.VITE_AUTH_STORAGE_KEY ?? VITE.REACT_APP_AUTH_STORAGE_KEY ??
    "mum-auth",
} as const;

export type AppConfig = typeof config;