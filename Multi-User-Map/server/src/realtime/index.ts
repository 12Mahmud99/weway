import type { Server as HttpServer } from "node:http";
import { Server as SocketServer } from "socket.io";
import { z } from "zod";
import { clientOrigins, env } from "../env.js";
import { verifyAccessToken } from "../lib/jwt.js";
import { prisma } from "../lib/prisma.js";

const locationSchema = z.object({
  longitude: z.number().finite().min(-180).max(180),
  latitude: z.number().finite().min(-90).max(90),
  status: z.enum(["moving", "idle"]).default("idle"),
  heading: z.number().finite().min(0).max(360).default(0),
});

type PresenceStatus = z.infer<typeof locationSchema>["status"];

interface PresenceEntry {
  id: string;
  name: string;
  color: string;
  icon: string;
  longitude: number;
  latitude: number;
  status: PresenceStatus;
  heading: number;
  updatedAt: number;
  hasLocation: boolean;
}

interface PublicPresence {
  id: string;
  name: string;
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

export function initRealtime(httpServer: HttpServer): SocketServer {
  const io = new SocketServer(httpServer, {
    cors: {
      origin: env.NODE_ENV === "production" ? clientOrigins : true,
      credentials: true,
    },
  });

  const presence = new Map<string, PresenceEntry>();

  const broadcast = (): void => {
    const users: PublicPresence[] = [];
    for (const entry of presence.values()) {
      if (!entry.hasLocation) continue;
      users.push({
        id: entry.id,
        name: entry.name,
        color: entry.color,
        icon: entry.icon,
        longitude: entry.longitude,
        latitude: entry.latitude,
        status: entry.status,
        heading: entry.heading,
        updatedAt: entry.updatedAt,
      });
    }
    io.emit("presence:update", { users });
  };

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
        select: { id: true, name: true, color: true, icon: true },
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
      color: string;
      icon: string;
    };

    if (presence.size >= env.MAX_USERS && !presence.has(user.id)) {
      socket.emit("presence:error", {
        message: "This map is full. Please try again later.",
      });
      socket.disconnect(true);
      return;
    }

    const existing = presence.get(user.id);
    presence.set(user.id, {
      id: user.id,
      name: user.name,
      color: user.color,
      icon: user.icon,
      longitude: existing?.longitude ?? 0,
      latitude: existing?.latitude ?? 0,
      status: existing?.status ?? "idle",
      heading: existing?.heading ?? 0,
      updatedAt: Date.now(),
      hasLocation: existing?.hasLocation ?? false,
    });

    socket.on("location:update", (payload: unknown) => {
      const parsed = locationSchema.safeParse(payload);
      const entry = presence.get(user.id);
      if (!parsed.success || !entry) return;
      entry.longitude = parsed.data.longitude;
      entry.latitude = parsed.data.latitude;
      entry.status = parsed.data.status;
      entry.heading = parsed.data.heading;
      entry.updatedAt = Date.now();
      entry.hasLocation = true;
      broadcast();
    });

    socket.on("disconnect", () => {
      presence.delete(user.id);
      broadcast();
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
    if (changed) broadcast();
  }, SWEEP_INTERVAL_MS);

  io.on("close", () => clearInterval(sweeper));

  return io;
}