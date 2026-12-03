import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ApiUser } from "../services/api";
import { config } from "../config";

interface AuthState {
  accessToken: string | null;
  user: ApiUser | null;
  setSession: (accessToken: string, user: ApiUser) => void;
  updateUser: (user: ApiUser) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      user: null,
      setSession: (accessToken, user) => set({ accessToken, user }),
      updateUser: (user) => set({ user }),
      clearSession: () => set({ accessToken: null, user: null }),
    }),
    { name: config.authStorageKey },
  ),
);