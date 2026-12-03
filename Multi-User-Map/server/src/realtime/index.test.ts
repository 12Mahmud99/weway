import { createServer, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { io as ioClient, type Socket } from "socket.io-client";
import type { Server as SocketServer } from "socket.io";
import { app } from "../app.js";
import { prisma } from "../lib/prisma.js";
import { signAccessToken } from "../lib/jwt.js";
import { initRealtime } from "./index.js";

interface PresenceUser {
  id: string;
  longitude: number;
  latitude: number;
}

interface TestUser {
  id: string;
  email: string;
  token: string;
}

let httpServer: HttpServer;
let io: SocketServer;
let port = 0;
const sockets: Socket[] = [];
const testUsers: TestUser[] = [];

function connect(token: string): Promise<Socket> {
  const socket = ioClient(`http://localhost:${port}`, {
    auth: { token },
    transports: ["websocket"],
  });
  sockets.push(socket);
  return new Promise((resolve, reject) => {
    socket.on("connect", () => resolve(socket));
    socket.on("connect_error", (error) => reject(error));
  });
}

function waitForPresence(
  socket: Socket,
  predicate: (users: PresenceUser[]) => boolean,
  timeoutMs = 4000,
): Promise<PresenceUser[]> {
  return new Promise((resolve, reject) => {
    const handler = (payload: { users: PresenceUser[] }): void => {
      if (predicate(payload.users)) {
        clearTimeout(timer);
        socket.off("presence:update", handler);
        resolve(payload.users);
      }
    };
    const timer = setTimeout(() => {
      socket.off("presence:update", handler);
      reject(new Error("Timed out waiting for presence update"));
    }, timeoutMs);
    socket.on("presence:update", handler);
  });
}

beforeAll(async () => {
  httpServer = createServer(app);
  io = initRealtime(httpServer);
  await new Promise<void>((resolve) => httpServer.listen(0, resolve));
  port = (httpServer.address() as AddressInfo).port;

  const stamp = Date.now();
  for (let index = 0; index < 2; index += 1) {
    const email = `rt_${stamp}_${index}@example.com`;
    const user = await prisma.user.create({
      data: {
        name: `RT ${index}`,
        email,
        color: index === 0 ? "#111111" : "#222222",
        passwordHash: "not-a-real-hash",
      },
    });
    testUsers.push({ id: user.id, email, token: signAccessToken(user.id) });
  }
});

afterAll(async () => {
  for (const socket of sockets) {
    socket.disconnect();
  }
  io.close();
  await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  await prisma.user.deleteMany({
    where: { email: { in: testUsers.map((user) => user.email) } },
  });
  await prisma.$disconnect();
});

describe("realtime presence (integration)", () => {
  it("broadcasts locations and removes a user on disconnect", async () => {
    const [first, second] = testUsers;
    const firstSocket = await connect(first.token);
    const secondSocket = await connect(second.token);

    firstSocket.emit("location:update", {
      longitude: 10,
      latitude: 20,
      status: "idle",
    });
    secondSocket.emit("location:update", {
      longitude: 30,
      latitude: 40,
      status: "moving",
    });

    const users = await waitForPresence(
      firstSocket,
      (current) =>
        current.some((user) => user.id === first.id) &&
        current.some((user) => user.id === second.id),
    );
    expect(users).toHaveLength(2);

    firstSocket.disconnect();

    const remaining = await waitForPresence(secondSocket, (current) =>
      current.every((user) => user.id !== first.id),
    );
    expect(remaining.some((user) => user.id === second.id)).toBe(true);
  });
});