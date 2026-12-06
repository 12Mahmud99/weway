import type { ExpoConfig } from "expo/config";

const APP_NAME = process.env.EXPO_PUBLIC_APP_NAME ?? "weway";
const SLUG = process.env.EXPO_PUBLIC_APP_SLUG ?? "weway";

const config: ExpoConfig = {
  name: APP_NAME,
  slug: SLUG,
  version: "1.0.0",
  orientation: "portrait",
  scheme: "weway",
  userInterfaceStyle: "dark",
  ios: {
    supportsTablet: true,
    bundleIdentifier: `com.weway.${SLUG}`,
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        "weway shares your live location with friends you approve.",
      NSMicrophoneUsageDescription:
        "weway uses your microphone for voice calls with friends.",
    },
  },
  android: {
    package: `com.weway.${SLUG}`,
    permissions: [
      "ACCESS_FINE_LOCATION", 
      "RECORD_AUDIO",
      "ACCESS_BACKGROUND_LOCATION",
      "FOREGROUND_SERVICE",
      "FOREGROUND_SERVICE_LOCATION"
    ],
  },
  web: {
    bundler: "metro",
    favicon: "./assets/favicon.png",
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    "expo-dev-client",
    [
      "expo-location",
      {
        locationAlwaysAndWhenInUsePermission:
          "weway shares your live location with friends you approve.",
        locationAlwaysPermission:
          "weway can update your location in the background so friends see you live.",
        isAndroidForegroundServiceEnabled: true,
        foregroundService: {
          notificationTitle: "weway Location Sharing",
          notificationBody: "Sharing live location with friends",
        },
      },
    ],
    [
      "@rnmapbox/maps",
      {
        RNMapboxMapsImpl: "mapbox",
        RNMapboxMapsVersion: "11.33.0",
        accessToken: process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? "",
      },
    ],
  ],
  extra: {
    serverUrl: process.env.EXPO_PUBLIC_SERVER_URL ?? "http://localhost:4000",
    livekitUrl: process.env.EXPO_PUBLIC_LIVEKIT_URL ?? "ws://localhost:7880",
    mapboxToken: process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? "",
  },
};

export default config;