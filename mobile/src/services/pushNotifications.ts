import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { getAccessToken } from "../store/authStore";
import { api } from "../services/api";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (!Device.isDevice) {
    console.log("Push notifications only work on a physical device");
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== "granted") {
    console.warn("Push notification permission not granted");
    return null;
  }

  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.expoConfig?.extra?.projectId;
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId,
    });
    return tokenData.data;
  } catch (err) {
    console.error("Failed to get push token:", err);
    return null;
  }
}

export async function sendPushTokenToServer(token: string): Promise<void> {
  const accessToken = getAccessToken();
  if (!accessToken) return;
  try {
    await api.registerPushToken(accessToken, token);
  } catch (err) {
    console.warn("Failed to register push token:", err);
  }
}

interface NotificationData {
  type: "friend_request" | "incoming_call";
  requestId?: string;
  roomName?: string;
  participants?: string[];
}

export function setupNotificationListeners(
  onFriendRequest?: (requestId: string) => void,
  onIncomingCall?: (roomName: string, participants: string[]) => void,
): () => void {
  const friendRequestListener = Notifications.addNotificationReceivedListener((notification) => {
    const data = notification.request.content.data as NotificationData | undefined;
    if (data?.type === "friend_request" && data?.requestId) {
      onFriendRequest?.(data.requestId);
    }
    if (data?.type === "incoming_call" && data?.roomName) {
      onIncomingCall?.(data.roomName, data.participants ?? []);
    }
  });

  const responseListener = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data as NotificationData | undefined;
    if (data?.type === "friend_request" && data?.requestId) {
      onFriendRequest?.(data.requestId);
    }
    if (data?.type === "incoming_call" && data?.roomName) {
      onIncomingCall?.(data.roomName, data.participants ?? []);
    }
  });

  return () => {
    friendRequestListener.remove();
    responseListener.remove();
  };
}

export async function scheduleLocalNotification(
  title: string,
  body: string,
  data?: Record<string, unknown>,
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: true,
    },
    trigger: null,
  });
}