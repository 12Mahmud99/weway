export interface Coordinates {
  longitude: number;
  latitude: number;
}

export type PresenceStatus = "moving" | "idle";

export type MarkerIcon = "person" | "car" | "bike" | "arrow";

export interface MapUser extends Coordinates {
  id: string;
  name: string;
  username: string;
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

export interface ApiUser {
  id: string;
  name: string;
  username: string;
  email: string;
  color: string;
  icon: MarkerIcon;
  shareLocation: boolean;
  createdAt: string;
}

export type FriendStatus = "none" | "friends" | "incoming" | "outgoing" | "blocked";

export interface FriendUser {
  id: string;
  name: string;
  username: string;
  color: string;
  icon: MarkerIcon;
  shareLocation: boolean;
  isOnline: boolean;
  status: FriendStatus;
}

export interface FriendRequest {
  id: string;
  from: FriendUser;
  createdAt: string;
}

export type CallState = "idle" | "incoming" | "outgoing" | "in-call";

export interface CallParticipant {
  id: string;
  name: string;
  color: string;
  muted: boolean;
}