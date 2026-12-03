import { createServer } from "node:http";
import { env } from "./env.js";
import { app } from "./app.js";
import { prisma } from "./lib/prisma.js";
import { initRealtime } from "./realtime/index.js";

const httpServer = createServer(app);
const io = initRealtime(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(
    `API + realtime listening on http://localhost:${env.PORT} (${env.NODE_ENV})`,
  );
});

async function shutdown(signal: string): Promise<void> {
  console.log(`${signal} received, shutting down`);
  io.close(() => {
    void prisma.$disconnect().finally(() => process.exit(0));
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));