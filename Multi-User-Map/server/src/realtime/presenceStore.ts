export type PresenceStatus = "moving" | "idle";

export interface PresenceEntry {
  id: string;
  name: string;
  username: string;
  color: string;
  icon: string;
  longitude: number;
  latitude: number;
  status: PresenceStatus;
  heading: number;
  updatedAt: number;
  hasLocation: boolean;
  shareLocation: boolean;
}

export const presence = new Map<string, PresenceEntry>();

let broadcastFn: (() => void) | null = null;

export function setBroadcastHook(fn: (() => void) | null): void {
  broadcastFn = fn;
}

function notify(): void {
  broadcastFn?.();
}

export function isOnline(userId: string): boolean {
  return presence.has(userId);
}

export function setPresenceShareLocation(
  userId: string,
  shareLocation: boolean,
): void {
  const entry = presence.get(userId);
  if (!entry) return;
  entry.shareLocation = shareLocation;
  notify();
}

export function clearPresence(): void {
  presence.clear();
}