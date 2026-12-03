import { beforeEach, describe, expect, it } from "vitest";
import { useMapStore } from "./useMapStore";

describe("useMapStore", () => {
  beforeEach(() => {
    useMapStore.setState({ self: null, users: [] });
  });

  it("sets the self location as idle on first fix", () => {
    useMapStore.getState().setSelfLocation({ longitude: 1, latitude: 2 });
    expect(useMapStore.getState().self).toEqual({
      longitude: 1,
      latitude: 2,
      status: "idle",
      heading: 0,
    });
  });

  it("marks the status as moving when the location changes", () => {
    const store = useMapStore.getState();
    store.setSelfLocation({ longitude: 1, latitude: 2 });
    useMapStore.getState().setSelfLocation({ longitude: 1.5, latitude: 2 });
    expect(useMapStore.getState().self?.status).toBe("moving");
  });

  it("clears the self location", () => {
    useMapStore.getState().setSelfLocation({ longitude: 1, latitude: 2 });
    useMapStore.getState().clearSelf();
    expect(useMapStore.getState().self).toBeNull();
  });

  it("replaces the presence list", () => {
    useMapStore.getState().setUsers([
      {
        id: "u1",
        name: "Ada",
        color: "#fff",
        icon: "person",
        longitude: 1,
        latitude: 2,
        status: "idle",
        heading: 0,
        isSelf: false,
        updatedAt: 0,
      },
    ]);
    expect(useMapStore.getState().users).toHaveLength(1);
  });
});