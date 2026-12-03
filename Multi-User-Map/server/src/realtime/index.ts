import type { Server as HttpServer } from "node:http";
import { Server as SocketServer } from "socket.io";
import { z } from "zod";
import { clientOrigins, env } from "../env.js";
import { verifyAccessToken } from "../lib/jwt.js";
import { prisma } from "../lib/prisma.js";
import {
  presence,
  setBroadcastHook,
  type PresenceEntry,
  type PresenceStatus,
} from "./presenceStore.js";

const locationSchema = z.object({
  longitude: z.number().finite().min(-180).max(180),
  latitude: z.number().finite().min(-90).max(90),
  status: z.enum(["moving", "idle"]).default("idle"),
  heading: z.number().finite().min(0).max(360).default(0),
});

interface PublicPresence {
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
}

const STALE_TIMEOUT_MS = 20_000;
const SWEEP_INTERVAL_MS = 5_000;
const FRIEND_CACHE_TTL_MS = 15_000;

export function initRealtime(httpServer: HttpServer): SocketServer {
  const io = new SocketServer(httpServer, {
    cors: {
      origin: env.NODE_ENV === "production" ? clientOrigins : true,
      credentials: true,
    },
  });

  const friendCache = new Map<string, Set<string>>();
  const friendCacheTime = new Map<string, number>();

  async function loadFriendIds(userId: string): Promise<Set<string>> {
    const friendships = await prisma.friendship.findMany({
      where: { OR: [{ userAId: userId }, { userBId: userId }] },
      select: { userAId: true, userBId: true },
    });
    const ids = new Set<string>();
    for (const f of friendships) {
      ids.add(f.userAId === userId ? f.userBId : f.userAId);
    }
    friendCache.set(userId, ids);
    friendCacheTime.set(userId, Date.now());
    return ids;
  }

  async function getFriendIds(userId: string): Promise<Set<string>> {
    const cached = friendCache.get(userId);
    const ts = friendCacheTime.get(userId) ?? 0;
    if (cached && Date.now() - ts < FRIEND_CACHE_TTL_MS) {
      return cached;
    }
    return loadFriendIds(userId);
  }

  const buildVisible = (friendSet: Set<string>): PublicPresence[] => {
    const users: PublicPresence[] = [];
    for (const entry of presence.values()) {
      if (!entry.hasLocation || !entry.shareLocation) continue;
      if (!friendSet.has(entry.id)) continue;
      users.push({
        id: entry.id,
        name: entry.name,
        username: entry.username,
        color: entry.color,
        icon: entry.icon,
        longitude: entry.longitude,
        latitude: entry.latitude,
        status: entry.status,
        heading: entry.heading,
        updatedAt: entry.updatedAt,
      });
    }
    return users;
  };

  const broadcast = async (): Promise<void> => {
    const sockets = Array.from(io.sockets.sockets.values());
    await Promise.all(
      sockets.map(async (socket) => {
        const viewer = socket.data.user as { id: string } | undefined;
        if (!viewer) return;
        const friendSet = await getFriendIds(viewer.id);
        socket.emit("presence:update", { users: buildVisible(friendSet) });
      }),
    );
  };

  setBroadcastHook(() => {
    void broadcast();
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (typeof token !== "string" || token.length === 0) {
        next(new Error("Authentication required"));
        return;
      }
      const { sub } = verifyAccessToken(token);
      const user = await prisma.user.findUnique({
        where: { id: sub },
        select: {
          id: true,
          name: true,
          username: true,
          color: true,
          icon: true,
          shareLocation: true,
        },
      });
      if (!user) {
        next(new Error("User not found"));
        return;
      }
      socket.data.user = user;
      next();
    } catch {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.data.user as {
      id: string;
      name: string;
      username: string;
      color: string;
      icon: string;
      shareLocation: boolean;
    };

    if (presence.size >= env.MAX_USERS && !presence.has(user.id)) {
      socket.emit("presence:error", {
        message: "This map is full. Please try again later.",
      });
      socket.disconnect(true);
      return;
    }

    const existing = presence.get(user.id);
    const entry: PresenceEntry = {
      id: user.id,
      name: user.name,
      username: user.username,
      color: user.color,
      icon: user.icon,
      longitude: existing?.longitude ?? 0,
      latitude: existing?.latitude ?? 0,
      status: existing?.status ?? "idle",
      heading: existing?.heading ?? 0,
      updatedAt: Date.now(),
      hasLocation: existing?.hasLocation ?? false,
      shareLocation: user.shareLocation,
    };
    presence.set(user.id, entry);
    void loadFriendIds(user.id).then(() => broadcast());

    socket.on("location:update", (payload: unknown) => {
      const parsed = locationSchema.safeParse(payload);
      const current = presence.get(user.id);
      if (!parsed.success || !current) return;
      current.longitude = parsed.data.longitude;
      current.latitude = parsed.data.latitude;
      current.status = parsed.data.status;
      current.heading = parsed.data.heading;
      current.updatedAt = Date.now();
      current.hasLocation = true;
      void broadcast();
    });

    socket.on("disconnect", () => {
      presence.delete(user.id);
      void broadcast();
    });
  });

  const sweeper = setInterval(() => {
    const now = Date.now();
    let changed = false;
    for (const [id, entry] of presence) {
      if (now - entry.updatedAt > STALE_TIMEOUT_MS) {
        presence.delete(id);
        changed = true;
      }
    }
    if (changed) void broadcast();
  }, SWEEP_INTERVAL_MS);

  const friendRefresher = setInterval(() => {
    for (const id of friendCache.keys()) {
      friendCacheTime.set(id, 0);
    }
  }, FRIEND_CACHE_TTL_MS);

  io.on("close", () => {
    clearInterval(sweeper);
    clearInterval(friendRefresher);
    setBroadcastHook(null);
    presence.clear();
  });

  return io;
}