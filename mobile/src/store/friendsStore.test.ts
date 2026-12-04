import { act, renderHook } from "@testing-library/react";
import { vi } from "vitest";

vi.mock("expo", () => ({ __DEV__: true }));
vi.mock("expo-constants", () => ({
  expoConfig: { extra: { eas: { projectId: "test-project" } } },
}));

vi.mock("../services/api", () => ({
  api: {
    listFriends: vi.fn(),
    listRequests: vi.fn(),
    searchUsers: vi.fn(),
    sendRequest: vi.fn(),
    respondRequest: vi.fn(),
    unfriend: vi.fn(),
    block: vi.fn(),
  },
}));

import { useFriendsStore } from "./friendsStore";
import { api } from "../services/api";

describe("friendsStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    act(() => {
      useFriendsStore.setState({ friends: [], requests: [], loading: false, error: null });
    });
  });

  it("refresh loads friends and requests", async () => {
    api.listFriends.mockResolvedValue({
      friends: [{ id: "1", name: "Friend", username: "friend", color: "#fff", icon: "person", shareLocation: true, isOnline: true, status: "friends" }],
    });
    api.listRequests.mockResolvedValue({
      requests: [{ id: "req-1", from: { id: "2", name: "Requester", username: "requester", color: "#f00", icon: "person", shareLocation: false, isOnline: false, status: "incoming" }, createdAt: new Date().toISOString() }],
    });

    const { result } = renderHook(() => useFriendsStore());
    await act(async () => {
      await result.current.refresh("test-token");
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.friends).toHaveLength(1);
    expect(result.current.requests).toHaveLength(1);
  });

  it("searchUsers calls api and returns results", async () => {
    api.searchUsers.mockResolvedValue({
      users: [{ id: "3", name: "Search", username: "search", color: "#0f0", icon: "person", shareLocation: false, isOnline: true, status: "none" }],
    });

    const { result } = renderHook(() => useFriendsStore());
    const users = await act(async () => {
      return await result.current.search("test-token", "search");
    });

    expect(api.searchUsers).toHaveBeenCalledWith("test-token", "search");
    expect(users).toHaveLength(1);
  });

  it("sendRequest calls api and refreshes", async () => {
    const { result } = renderHook(() => useFriendsStore());
    api.sendRequest.mockResolvedValue({});
    api.listFriends.mockResolvedValue({ friends: [] });
    api.listRequests.mockResolvedValue({ requests: [] });

    await act(async () => {
      await result.current.sendRequest("test-token", { username: "newfriend" });
    });

    expect(api.sendRequest).toHaveBeenCalledWith("test-token", { username: "newfriend" });
  });

  it("respond calls api and refreshes", async () => {
    const { result } = renderHook(() => useFriendsStore());
    api.respondRequest.mockResolvedValue({});
    api.listFriends.mockResolvedValue({ friends: [] });
    api.listRequests.mockResolvedValue({ requests: [] });

    await act(async () => {
      await result.current.respond("test-token", "req-1", "accept");
    });

    expect(api.respondRequest).toHaveBeenCalledWith("test-token", { requestId: "req-1", action: "accept" });
  });
});