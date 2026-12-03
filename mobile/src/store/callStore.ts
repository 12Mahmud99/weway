import { create } from "zustand";
import type { CallParticipant, CallState } from "../types";

interface CallStateStore {
  state: CallState;
  roomName: string | null;
  participants: CallParticipant[];
  muted: boolean;
  startOutgoing: (roomName: string, participants: CallParticipant[]) => void;
  incoming: (roomName: string, participants: CallParticipant[]) => void;
  accept: () => void;
  reject: () => void;
  end: () => void;
  toggleMute: () => void;
}

export const useCallStore = create<CallStateStore>((set) => ({
  state: "idle",
  roomName: null,
  participants: [],
  muted: false,

  startOutgoing: (roomName, participants) =>
    set({ state: "outgoing", roomName, participants, muted: false }),

  incoming: (roomName, participants) =>
    set({ state: "incoming", roomName, participants, muted: false }),

  accept: () => set({ state: "in-call" }),

  reject: () => set({ state: "idle", roomName: null, participants: [] }),

  end: () => set({ state: "idle", roomName: null, participants: [], muted: false }),

  toggleMute: () => set((s) => ({ muted: !s.muted })),
}));