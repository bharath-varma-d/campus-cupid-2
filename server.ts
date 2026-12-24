import "dotenv/config";
import { AsyncLocalStorage } from "node:async_hooks";
import http from "http";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import prisma from "./src/lib/db";
import { getSessionFromCookieHeader } from "./src/lib/session-core";
import { getBlockedUserIds } from "./src/lib/profile-helper";

// Next.js 15 App Router expects globalThis.AsyncLocalStorage when booting via a custom server.
if (!(globalThis as unknown as { AsyncLocalStorage?: unknown }).AsyncLocalStorage) {
  (globalThis as unknown as { AsyncLocalStorage: typeof AsyncLocalStorage }).AsyncLocalStorage =
    AsyncLocalStorage;
}

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0";
const port = Number(process.env.PORT || "3000");

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Track active socket counts per user for accurate multi-tab presence
const onlineCounts = new Map<string, number>();

async function main() {
  await app.prepare();

  const server = http.createServer((req, res) => {
    handle(req, res);
  });

  const io = new SocketIOServer(server, {
    path: "/api/socket",
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || true,
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  globalThis.__campusCupidIO = io;

  // Authenticate every Socket.IO connection via the HttpOnly session cookie
  io.use(async (socket, nextMiddleware) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie;
      const session = await getSessionFromCookieHeader(cookieHeader);
      if (!session) {
        return nextMiddleware(new Error("Unauthorized"));
      }
      socket.data.userId = session.userId;
      socket.data.role = session.role;
      nextMiddleware();
    } catch {
      nextMiddleware(new Error("Authentication failed"));
    }
  });

  io.on("connection", async (socket) => {
    const userId = socket.data.userId as string;
    socket.join(`user:${userId}`);

    const prevCount = onlineCounts.get(userId) ?? 0;
    onlineCounts.set(userId, prevCount + 1);
    if (prevCount === 0) {
      await prisma.user
        .update({
          where: { id: userId },
          data: { isOnline: true, lastActiveAt: new Date() },
        })
        .catch(() => {});
      socket.broadcast.emit("presence:update", { userId, isOnline: true });
    }

    socket.on("conversation:join", async (conversationId: string) => {
      if (typeof conversationId !== "string" || !conversationId) return;
      const conv = await prisma.conversation.findUnique({
        where: { id: conversationId },
        include: { match: { select: { status: true } } },
      });
      if (!conv) return;
      if (conv.userAId !== userId && conv.userBId !== userId) return;
      if (conv.match.status !== "ACTIVE") return;
      const otherId = conv.userAId === userId ? conv.userBId : conv.userAId;
      const blocked = await getBlockedUserIds(userId);
      if (blocked.has(otherId)) return;
      socket.join(`conversation:${conversationId}`);
    });

    socket.on("conversation:leave", (conversationId: string) => {
      if (typeof conversationId === "string") {
        socket.leave(`conversation:${conversationId}`);
      }
    });

    socket.on("typing:start", async (payload: { conversationId: string }) => {
      if (!payload?.conversationId) return;
      if (!socket.rooms.has(`conversation:${payload.conversationId}`)) return;
      socket.to(`conversation:${payload.conversationId}`).emit("typing:update", {
        conversationId: payload.conversationId,
        userId,
        isTyping: true,
      });
    });

    socket.on("typing:stop", async (payload: { conversationId: string }) => {
      if (!payload?.conversationId) return;
      if (!socket.rooms.has(`conversation:${payload.conversationId}`)) return;
      socket.to(`conversation:${payload.conversationId}`).emit("typing:update", {
        conversationId: payload.conversationId,
        userId,
        isTyping: false,
      });
    });

    socket.on("disconnect", async () => {
      const count = (onlineCounts.get(userId) ?? 1) - 1;
      if (count <= 0) {
        onlineCounts.delete(userId);
        await prisma.user
          .update({
            where: { id: userId },
            data: { isOnline: false, lastActiveAt: new Date() },
          })
          .catch(() => {});
        socket.broadcast.emit("presence:update", {
          userId,
          isOnline: false,
          lastActiveAt: new Date().toISOString(),
        });
      } else {
        onlineCounts.set(userId, count);
      }
    });
  });

  server.listen(port, hostname, () => {
    console.log(`> Campus Cupid 2.0 ready on http://localhost:${port}`);
    console.log(`> Socket.IO real-time server mounted at /api/socket`);
  });
}

main().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
