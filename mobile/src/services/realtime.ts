import { io, type Socket } from "socket.io-client";
import { config } from "../config";
import type {
  Coordinates,
  MapUser,
  PresenceStatus,
  RealtimeClient,
  RealtimePresence,
} from "../types";

export function createSocketClient(
  token: string,
  selfId: string,
): RealtimeClient {
  const socket: Socket = io(config.serverUrl, {
    auth: { token },
    transports: ["websocket"],
  });

  const listeners = new Set<(presence: RealtimePresence) => void>();
  let selfLocation:
    | (Coordinates & { status: PresenceStatus; heading: number })
    | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const emit = (users: MapUser[]): void => {
    const presence: RealtimePresence = {
      users: users.map((user) => ({ ...user, isSelf: user.id === selfId })),
    };
    listeners.forEach((listener) => listener(presence));
  };

  socket.on("presence:update", (payload: { users: MapUser[] }) => {
    emit(payload.users ?? []);
  });

  return {
    connect() {
      socket.connect();
      if (heartbeat) clearInterval(heartbeat);
      heartbeat = setInterval(() => {
        if (selfLocation) {
          socket.emit("location:update", selfLocation);
        }
      }, 4000);
    },
    disconnect() {
      if (heartbeat) {
        clearInterval(heartbeat);
        heartbeat = null;
      }
      socket.removeAllListeners();
      socket.disconnect();
      listeners.clear();
    },
    publishLocation(location) {
      selfLocation = {
        longitude: location.longitude,
        latitude: location.latitude,
        status: location.status,
        heading: location.heading ?? 0,
      };
      socket.emit("location:update", selfLocation);
    },
    subscribe(onPresence) {
      listeners.add(onPresence);
      return () => {
        listeners.delete(onPresence);
      };
    },
  };
}