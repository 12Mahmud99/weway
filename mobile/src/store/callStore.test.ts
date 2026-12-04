import { act, renderHook } from "@testing-library/react";
import { useCallStore } from "./callStore";
import type { CallParticipant } from "../types";

describe("callStore", () => {
  beforeEach(() => {
    act(() => {
      useCallStore.setState({ state: "idle", roomName: null, participants: [], muted: false });
    });
  });

  it("startOutgoing sets outgoing state with room and participants", () => {
    const { result } = renderHook(() => useCallStore());
    const participants: CallParticipant[] = [
      { id: "1", name: "A", color: "#f00", muted: false },
      { id: "2", name: "B", color: "#0f0", muted: false },
    ];

    act(() => {
      result.current.startOutgoing("room-123", participants);
    });

    expect(result.current.state).toBe("outgoing");
    expect(result.current.roomName).toBe("room-123");
    expect(result.current.participants).toEqual(participants);
    expect(result.current.muted).toBe(false);
  });

  it("incoming sets incoming state", () => {
    const { result } = renderHook(() => useCallStore());
    act(() => {
      result.current.incoming("room-456", [{ id: "1", name: "A", color: "#f00", muted: false }]);
    });
    expect(result.current.state).toBe("incoming");
    expect(result.current.roomName).toBe("room-456");
  });

  it("accept changes state to in-call", () => {
    const { result } = renderHook(() => useCallStore());
    act(() => {
      result.current.incoming("room-1", []);
    });
    act(() => {
      result.current.accept();
    });
    expect(result.current.state).toBe("in-call");
  });

  it("reject resets to idle", () => {
    const { result } = renderHook(() => useCallStore());
    act(() => {
      result.current.incoming("room-1", []);
    });
    act(() => {
      result.current.reject();
    });
    expect(result.current.state).toBe("idle");
    expect(result.current.roomName).toBeNull();
    expect(result.current.participants).toHaveLength(0);
  });

  it("end resets to idle", () => {
    const { result } = renderHook(() => useCallStore());
    act(() => {
      result.current.startOutgoing("room-1", []);
    });
    act(() => {
      result.current.end();
    });
    expect(result.current.state).toBe("idle");
    expect(result.current.roomName).toBeNull();
    expect(result.current.muted).toBe(false);
  });

  it("toggleMute flips muted flag", () => {
    const { result } = renderHook(() => useCallStore());
    expect(result.current.muted).toBe(false);
    act(() => {
      result.current.toggleMute();
    });
    expect(result.current.muted).toBe(true);
    act(() => {
      result.current.toggleMute();
    });
    expect(result.current.muted).toBe(false);
  });
});