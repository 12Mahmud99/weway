import Constants from "expo-constants";

interface ExtraConfig {
  serverUrl: string;
  livekitUrl: string;
  mapboxToken: string;
}

const extra = (Constants.expoConfig?.extra ?? {}) as Partial<ExtraConfig>;

export const config = {
  serverUrl: extra.serverUrl ?? "http://localhost:4000",
  livekitUrl: extra.livekitUrl ?? "ws://localhost:7880",
  mapboxToken: extra.mapboxToken ?? "",
  appName: process.env.EXPO_PUBLIC_APP_NAME ?? "weway",
} as const;