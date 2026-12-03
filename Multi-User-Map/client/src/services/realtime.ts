import { io, type Socket } from "socket.io-client";
import type {
  Coordinates,
  MapUser,
  MarkerIcon,
  PresenceStatus,
  RealtimeClient,
  RealtimePresence,
} from "../types";

interface RealtimeOptions {
  selfId: string;
  selfName: string;
  selfColor: string;
  selfIcon: MarkerIcon;
}

const MOCK_PEERS = [
  {
    id: "peer-ava",
    name: "Ava",
    color: "#f472b6",
    icon: "person" as MarkerIcon,
    base: { longitude: -122.42, latitude: 37.78 },
  },
  {
    id: "peer-liam",
    name: "Liam",
    color: "#38bdf8",
    icon: "car" as MarkerIcon,
    base: { longitude: -122.38, latitude: 37.82 },
  },
  {
    id: "peer-noah",
    name: "Noah",
    color: "#34d399",
    icon: "bike" as MarkerIcon,
    base: { longitude: -122.45, latitude: 37.74 },
  },
];

function createMockClient(options: RealtimeOptions): RealtimeClient {
  const listeners = new Set<(presence: RealtimePresence) => void>();
  let selfLocation:
    | (Coordinates & { status: PresenceStatus; heading: number })
    | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  const phase: Record<string, number> = {};

  const buildPresence = (): RealtimePresence => {
    const peers: MapUser[] = MOCK_PEERS.map((peer) => {
      const t = (phase[peer.id] ?? 0) + 0.35;
      phase[peer.id] = t;
      const status: PresenceStatus =
        Math.floor(t) % 4 === 0 ? "idle" : "moving";
      return {
        id: peer.id,
        name: peer.name,
        color: peer.color,
        icon: peer.icon,
        status,
        heading: (t * 40) % 360,
        isSelf: false,
        longitude: peer.base.longitude + Math.sin(t) * 0.003,
        latitude: peer.base.latitude + Math.cos(t * 0.8) * 0.003,
        updatedAt: Date.now(),
      };
    });

    if (selfLocation) {
      peers.unshift({
        id: options.selfId,
        name: options.selfName,
        color: options.selfColor,
        icon: options.selfIcon,
        status: selfLocation.status,
        heading: selfLocation.heading,
        isSelf: true,
        longitude: selfLocation.longitude,
        latitude: selfLocation.latitude,
        updatedAt: Date.now(),
      });
    }

    return { users: peers };
  };

  const emit = () => {
    const presence = buildPresence();
    listeners.forEach((listener) => listener(presence));
  };

  return {
    connect() {
      if (timer) return;
      emit();
      timer = setInterval(emit, 1000);
    },
    disconnect() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      listeners.clear();
    },
    publishLocation(location) {
      selfLocation = location;
      emit();
    },
    subscribe(onPresence) {
      listeners.add(onPresence);
      onPresence(buildPresence());
      return () => listeners.delete(onPresence);
    },
  };
}

export function createRealtimeClient(
  mode: "mock" | "socket",
  options: RealtimeOptions,
): RealtimeClient {
  if (mode === "socket") {
    return createMockClient(options);
  }
  return createMockClient(options);
}

const SERVER_URL =
  import.meta.env.VITE_SERVER_URL ??
  `${window.location.protocol}//${window.location.hostname}:4000`;

export function createSocketClient(
  token: string,
  selfId: string,
): RealtimeClient {
  const socket: Socket = io(SERVER_URL, {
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
    emit(payload.users);
  });

  return {
    connect() {
      socket.connect();
      if (heartbeat) {
        clearInterval(heartbeat);
      }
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