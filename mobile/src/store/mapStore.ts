import { create } from "zustand";
import type { FocusTarget, MapUser, PresenceStatus, SelfLocation } from "../types";

interface MapState {
  self: SelfLocation | null;
  users: MapUser[];
  focus: FocusTarget | null;
  setSelfLocation: (coords: SelfLocation) => void;
  clearSelf: () => void;
  setUsers: (users: MapUser[]) => void;
  setFocus: (focus: FocusTarget | null) => void;
}

export const useMapStore = create<MapState>((set) => ({
  self: null,
  users: [],
  focus: null,
  setSelfLocation: (coords) => set({ self: coords }),
  clearSelf: () => set({ self: null }),
  setUsers: (users) => set({ users }),
  setFocus: (focus) => set({ focus }),
}));