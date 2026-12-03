export interface Coordinates {
  longitude: number;
  latitude: number;
}

export interface ViewState extends Coordinates {
  zoom: number;
  bearing: number;
  pitch: number;
}

export type PresenceStatus = "moving" | "idle";

export type MarkerIcon = "person" | "car" | "bike" | "arrow";

export interface MapUser extends Coordinates {
  id: string;
  name: string;
  color: string;
  icon: MarkerIcon;
  status: PresenceStatus;
  heading: number;
  isSelf: boolean;
  updatedAt: number;
}

export interface SelfLocation extends Coordinates {
  status: PresenceStatus;
  heading: number;
}

export interface FocusTarget {
  center: [number, number];
  zoom: number;
  key: number;
}

export type RealtimeMode = "mock" | "socket";

export interface RealtimePresence {
  users: MapUser[];
}

export interface RealtimeClient {
  connect(): void;
  disconnect(): void;
  publishLocation(
    location: Coordinates & { status: PresenceStatus; heading: number },
  ): void;
  subscribe(onPresence: (presence: RealtimePresence) => void): () => void;
}