import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "./authStore";
import type { ApiUser } from "../services/api";

const user: ApiUser = {
  id: "u1",
  name: "Ada",
  email: "ada@example.com",
  color: "#fff",
  icon: "person",
  createdAt: new Date(0).toISOString(),
};

describe("useAuthStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.getState().clearSession();
  });

  it("stores the session", () => {
    useAuthStore.getState().setSession("token", user);
    expect(useAuthStore.getState().accessToken).toBe("token");
    expect(useAuthStore.getState().user).toEqual(user);
  });

  it("updates the user", () => {
    useAuthStore.getState().setSession("token", user);
    useAuthStore.getState().updateUser({ ...user, name: "Ada L." });
    expect(useAuthStore.getState().user?.name).toBe("Ada L.");
  });

  it("clears the session", () => {
    useAuthStore.getState().setSession("token", user);
    useAuthStore.getState().clearSession();
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
  });
});