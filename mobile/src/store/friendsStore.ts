import { create } from "zustand";
import { api } from "../services/api";
import type { FriendRequest, FriendUser } from "../types";

interface FriendsState {
  friends: FriendUser[];
  requests: FriendRequest[];
  loading: boolean;
  error: string | null;
  refresh: (accessToken: string) => Promise<void>;
  search: (accessToken: string, q: string) => Promise<FriendUser[]>;
  sendRequest: (
    accessToken: string,
    body: { username?: string; email?: string },
  ) => Promise<void>;
  respond: (
    accessToken: string,
    requestId: string,
    action: "accept" | "decline",
  ) => Promise<void>;
  unfriend: (accessToken: string, id: string) => Promise<void>;
  block: (accessToken: string, body: { username?: string; id?: string }) => Promise<void>;
}

export const useFriendsStore = create<FriendsState>((set, get) => ({
  friends: [],
  requests: [],
  loading: false,
  error: null,

  refresh: async (accessToken) => {
    set({ loading: true, error: null });
    try {
      const [friends, requests] = await Promise.all([
        api.listFriends(accessToken),
        api.listRequests(accessToken),
      ]);
      set({ friends: friends.friends, requests: requests.requests, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Failed to load friends",
        loading: false,
      });
    }
  },

  search: async (accessToken, q) => {
    const { users } = await api.searchUsers(accessToken, q);
    return users;
  },

  sendRequest: async (accessToken, body) => {
    await api.sendRequest(accessToken, body);
    await get().refresh(accessToken);
  },

  respond: async (accessToken, requestId, action) => {
    await api.respondRequest(accessToken, { requestId, action });
    await get().refresh(accessToken);
  },

  unfriend: async (accessToken, id) => {
    await api.unfriend(accessToken, id);
    await get().refresh(accessToken);
  },

  block: async (accessToken, body) => {
    await api.block(accessToken, body);
    await get().refresh(accessToken);
  },
}));