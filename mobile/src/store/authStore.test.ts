import { vi } from "vitest";

vi.mock("expo", () => ({ __DEV__: true }));

import { act, renderHook } from "@testing-library/react";
import { useAuthStore, getRefreshToken, getAccessToken } from "./authStore";
import { api } from "../services/api";
import * as SecureStore from "expo-secure-store";

vi.mock("expo-secure-store", () => ({
  setItemAsync: vi.fn(),
  getItemAsync: vi.fn(),
  deleteItemAsync: vi.fn(),
}));

const mockSecureStore = SecureStore as ReturnType<typeof vi.fn>;

describe("authStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    act(() => {
      useAuthStore.setState({ accessToken: null, user: null, hydrated: false });
    });
  });

  it("hydrates from SecureStore on startup", async () => {
    mockSecureStore.getItemAsync.mockResolvedValueOnce("test-access-token");
    api.me.mockResolvedValue({
      user: { id: "1", name: "Test", username: "test", email: "test@test.com", color: "#fff", icon: "person", shareLocation: false, createdAt: new Date().toISOString() },
    });

    const { result } = renderHook(() => useAuthStore());

    await act(async () => {
      await result.current.hydrate();
    });

    expect(result.current.hydrated).toBe(true);
    expect(result.current.accessToken).toBe("test-access-token");
  });

  it("clears session and SecureStore on clearSession", async () => {
    const { result } = renderHook(() => useAuthStore());
    act(() => {
      result.current.setSession({
        accessToken: "test-access",
        refreshToken: "test-refresh",
        user: { id: "1", name: "Test", username: "test", email: "test@test.com", color: "#fff", icon: "person", shareLocation: false, createdAt: new Date().toISOString() },
      });
    });

    await act(async () => {
      result.current.clearSession();
    });

    expect(result.current.accessToken).toBeNull();
    expect(result.current.user).toBeNull();
    expect(mockSecureStore.deleteItemAsync).toHaveBeenCalledWith("weway-access");
    expect(mockSecureStore.deleteItemAsync).toHaveBeenCalledWith("weway-refresh");
  });

  it("setSession persists tokens to SecureStore", async () => {
    const { result } = renderHook(() => useAuthStore());
    act(() => {
      result.current.setSession({
        accessToken: "new-access",
        refreshToken: "new-refresh",
        user: { id: "1", name: "Test", username: "test", email: "test@test.com", color: "#fff", icon: "person", shareLocation: false, createdAt: new Date().toISOString() },
      });
    });

    // Wait for the async persist to complete
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    expect(result.current.accessToken).toBe("new-access");
    expect(mockSecureStore.setItemAsync).toHaveBeenCalledWith("weway-access", "new-access");
    expect(mockSecureStore.setItemAsync).toHaveBeenCalledWith("weway-refresh", "new-refresh");
  });

  it("getAccessToken returns current token", () => {
    const { result } = renderHook(() => useAuthStore());
    act(() => {
      useAuthStore.setState({ accessToken: "direct-access" });
    });
    expect(getAccessToken()).toBe("direct-access");
  });
});