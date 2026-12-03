import { create } from "zustand";
import type {
  Coordinates,
  MapUser,
  PresenceStatus,
  SelfLocation,
  ViewState,
} from "../types";

const INITIAL_VIEW: ViewState = {
  longitude: -122.4,
  latitude: 37.8,
  zoom: 12,
  bearing: 0,
  pitch: 0,
};

const MOVEMENT_EPSILON = 0.00001;

interface MapState {
  viewState: ViewState;
  setViewState: (viewState: ViewState) => void;

  selfId: string;
  self: SelfLocation | null;
  setSelfLocation: (location: Coordinates & { heading?: number }) => void;
  clearSelf: () => void;

  users: MapUser[];
  setUsers: (users: MapUser[]) => void;
}

function computeStatus(
  next: Coordinates,
  prev: Coordinates | null,
): PresenceStatus {
  if (!prev) return "idle";
  const diff =
    Math.abs(next.longitude - prev.longitude) +
    Math.abs(next.latitude - prev.latitude);
  return diff > MOVEMENT_EPSILON ? "moving" : "idle";
}

function createSelfId(): string {
  return `self-${Math.random().toString(36).slice(2, 8)}`;
}

export const useMapStore = create<MapState>((set) => ({
  viewState: INITIAL_VIEW,
  setViewState: (viewState) => set({ viewState }),

  selfId: createSelfId(),
  self: null,
  setSelfLocation: (location) =>
    set((state) => ({
      self: {
        longitude: location.longitude,
        latitude: location.latitude,
        status: computeStatus(location, state.self),
        heading: location.heading ?? state.self?.heading ?? 0,
      },
    })),
  clearSelf: () => set({ self: null }),

  users: [],
  setUsers: (users) => set({ users }),
}));