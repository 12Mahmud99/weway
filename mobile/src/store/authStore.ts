import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { api, type AuthResponse } from "../services/api";
import type { ApiUser } from "../types";

const ACCESS_KEY = "weway-access";
const REFRESH_KEY = "weway-refresh";

interface AuthState {
  accessToken: string | null;
  user: ApiUser | null;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setSession: (session: AuthResponse) => void;
  updateUser: (user: ApiUser) => void;
  clearSession: () => void;
}

async function persist(accessToken: string, refreshToken?: string): Promise<void> {
  await SecureStore.setItemAsync(ACCESS_KEY, accessToken);
  if (refreshToken) {
    await SecureStore.setItemAsync(REFRESH_KEY, refreshToken);
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  user: null,
  hydrated: false,

  hydrate: async () => {
    try {
      const accessToken = await SecureStore.getItemAsync(ACCESS_KEY);
      if (!accessToken) {
        set({ hydrated: true });
        return;
      }
      const { user } = await api.me(accessToken);
      set({ accessToken, user, hydrated: true });
    } catch {
      await clearTokens();
      set({ accessToken: null, user: null, hydrated: true });
    }
  },

  setSession: (session) => {
    set({ accessToken: session.accessToken, user: session.user });
    void persist(session.accessToken, session.refreshToken);
  },

  updateUser: (user) => set({ user }),

  clearSession: () => {
    set({ accessToken: null, user: null });
    void clearTokens();
  },
}));

async function clearTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(ACCESS_KEY);
  await SecureStore.deleteItemAsync(REFRESH_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_KEY);
}

export function getAccessToken(): string | null {
  return useAuthStore.getState().accessToken;
}