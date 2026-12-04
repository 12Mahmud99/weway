import * as TaskManager from "expo-task-manager";
import * as Location from "expo-location";
import { useAuthStore } from "../store/authStore";
import { createSocketClient } from "../services/realtime";

const BACKGROUND_LOCATION_TASK = "weway-background-location";

TaskManager.defineTask(BACKGROUND_LOCATION_TASK, async ({ data, error }) => {
  if (error) {
    console.error("Background location error:", error);
    return;
  }
  if (!data) return;

  const { locations } = data as { locations: Location.LocationObject[] };
  const location = locations[0];
  if (!location) return;

  const { accessToken, user } = useAuthStore.getState();
  if (!accessToken || !user?.id) return;

  const client = createSocketClient(accessToken, user.id);
  client.connect();
  client.publishLocation({
    longitude: location.coords.longitude,
    latitude: location.coords.latitude,
    status: "moving",
    heading: location.coords.heading ?? 0,
  });
  setTimeout(() => client.disconnect(), 1000);
});

export async function startBackgroundLocationUpdates(): Promise<void> {
  const { status } = await Location.requestBackgroundPermissionsAsync();
  if (status !== "granted") {
    console.warn("Background location permission not granted");
    return;
  }
  const hasStarted = await TaskManager.isTaskRegisteredAsync(BACKGROUND_LOCATION_TASK);
  if (!hasStarted) {
    await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, {
      accuracy: Location.Accuracy.High,
      distanceInterval: 50,
      timeInterval: 30000,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: "weway is sharing your location",
        notificationBody: "Tap to open the app",
      },
    });
  }
}

export async function stopBackgroundLocationUpdates(): Promise<void> {
  const hasStarted = await TaskManager.isTaskRegisteredAsync(BACKGROUND_LOCATION_TASK);
  if (hasStarted) {
    await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
  }
}