import { vi } from "vitest";

vi.mock("expo", () => ({
  __DEV__: true,
}));

import { vi as vi2 } from "vitest";

vi2.mock("expo-secure-store", () => ({
  setItemAsync: vi2.fn(),
  getItemAsync: vi2.fn(),
  deleteItemAsync: vi2.fn(),
}));

vi2.mock("expo-location", () => ({
  requestForegroundPermissionsAsync: vi2.fn().mockResolvedValue({ status: "granted" }),
  requestBackgroundPermissionsAsync: vi2.fn().mockResolvedValue({ status: "granted" }),
  getCurrentPositionAsync: vi2.fn().mockResolvedValue({
    coords: { longitude: -122.4, latitude: 37.8, heading: 0 },
  }),
  watchPositionAsync: vi2.fn().mockResolvedValue({ remove: vi2.fn() }),
  startLocationUpdatesAsync: vi2.fn(),
  stopLocationUpdatesAsync: vi2.fn(),
  Accuracy: { High: "high" },
}));

vi2.mock("expo-notifications", () => ({
  setNotificationHandler: vi2.fn(),
  getPermissionsAsync: vi2.fn().mockResolvedValue({ status: "granted" }),
  requestPermissionsAsync: vi2.fn().mockResolvedValue({ status: "granted" }),
  getExpoPushTokenAsync: vi2.fn().mockResolvedValue({ data: "test-push-token" }),
  addNotificationReceivedListener: vi2.fn().mockReturnValue({ remove: vi2.fn() }),
  addNotificationResponseReceivedListener: vi2.fn().mockReturnValue({ remove: vi2.fn() }),
  scheduleNotificationAsync: vi2.fn(),
}));

vi2.mock("expo-device", () => ({
  isDevice: true,
}));

vi2.mock("expo-constants", () => ({
  expoConfig: {
    extra: { eas: { projectId: "test-project" } },
  },
}));

vi2.mock("expo-task-manager", () => ({
  defineTask: vi2.fn(),
  isTaskRegisteredAsync: vi2.fn().mockResolvedValue(false),
}));

vi2.mock("@rnmapbox/maps", () => ({
  setAccessToken: vi2.fn(),
  MapView: ({ children }: { children: React.ReactNode }) => <div data-testid="mapview">{children}</div>,
  Camera: ({ children }: { children: React.ReactNode }) => <div data-testid="camera">{children}</div>,
  PointAnnotation: ({ children }: { children: React.ReactNode }) => <div data-testid="point">{children}</div>,
  StyleURL: { Street: "mapbox://styles/mapbox/streets-v11" },
  View: ({ children }: { children: React.ReactNode }) => <div data-testid="mapbox-view">{children}</div>,
}));

vi2.mock("mapbox-gl", () => ({
  accessToken: "",
  Map: vi2.fn().mockImplementation(() => ({
    on: vi2.fn(),
    remove: vi2.fn(),
    flyTo: vi2.fn(),
  })),
}));

global.IntersectionObserver = vi2.fn().mockImplementation(() => ({
  observe: vi2.fn(),
  unobserve: vi2.fn(),
  disconnect: vi2.fn(),
}));

global.ResizeObserver = vi2.fn().mockImplementation(() => ({
  observe: vi2.fn(),
  unobserve: vi2.fn(),
  disconnect: vi2.fn(),
}));