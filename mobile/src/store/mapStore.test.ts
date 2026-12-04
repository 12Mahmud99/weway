import { act, renderHook } from "@testing-library/react";
import { useMapStore } from "./mapStore";
import type { Coordinates, FocusTarget, SelfLocation, MapUser } from "../types";

describe("mapStore", () => {
  beforeEach(() => {
    act(() => {
      useMapStore.setState({ self: null, users: [], focus: null });
    });
  });

  it("setSelfLocation stores location with status and heading", () => {
    const { result } = renderHook(() => useMapStore());
    const coords: SelfLocation = { longitude: -122.4, latitude: 37.8, status: "moving", heading: 90 };

    act(() => {
      result.current.setSelfLocation(coords);
    });

    expect(result.current.self).toEqual(coords);
  });

  it("clearSelf removes self location", () => {
    const { result } = renderHook(() => useMapStore());
    act(() => {
      result.current.setSelfLocation({ longitude: 0, latitude: 0, status: "idle", heading: 0 });
    });
    act(() => {
      result.current.clearSelf();
    });
    expect(result.current.self).toBeNull();
  });

  it("setUsers replaces user array", () => {
    const { result } = renderHook(() => useMapStore());
    const users: MapUser[] = [
      { id: "1", name: "A", username: "a", color: "#f00", icon: "person", status: "idle", heading: 0, isSelf: false, longitude: 0, latitude: 0, updatedAt: Date.now() },
    ];

    act(() => {
      result.current.setUsers(users);
    });

    expect(result.current.users).toEqual(users);
  });

  it("setFocus stores focus target", () => {
    const { result } = renderHook(() => useMapStore());
    const focus: FocusTarget = { center: [-122.4, 37.8], zoom: 14, key: 123 };

    act(() => {
      result.current.setFocus(focus);
    });

    expect(result.current.focus).toEqual(focus);
  });

  it("setFocus with null clears focus", () => {
    const { result } = renderHook(() => useMapStore());
    act(() => {
      result.current.setFocus({ center: [0, 0], zoom: 10, key: 1 });
    });
    act(() => {
      result.current.setFocus(null);
    });
    expect(result.current.focus).toBeNull();
  });
});