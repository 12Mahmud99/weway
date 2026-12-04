import { Stack, useRouter } from "expo-router";
import { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { useAuthStore } from "../src/store/authStore";
import { registerForPushNotificationsAsync, sendPushTokenToServer, setupNotificationListeners } from "../src/services/pushNotifications";

export default function RootLayout() {
  const router = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);
  const hydrated = useAuthStore((s) => s.hydrated);
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!hydrated) return;
    if (!accessToken) {
      router.replace("/signin");
    }
  }, [hydrated, accessToken, router]);

  useEffect(() => {
    if (!hydrated || !accessToken) return;

    let cleanup: (() => void) | null = null;

    async function initNotifications() {
      const token = await registerForPushNotificationsAsync();
      if (token) {
        await sendPushTokenToServer(token);
      }
      cleanup = setupNotificationListeners(
        (requestId) => {
          console.log("Friend request notification:", requestId);
        },
        (roomName, participants) => {
          console.log("Incoming call notification:", roomName, participants);
        },
      );
    }

    void initNotifications();

    return () => {
      cleanup?.();
    };
  }, [hydrated, accessToken]);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#0b1020" },
        }}
      />
    </>
  );
}