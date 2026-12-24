import type { Server as SocketIOServer } from "socket.io";

declare global {
  // eslint-disable-next-line no-var
  var __campusCupidIO: SocketIOServer | undefined;
}

export function getIO(): SocketIOServer | undefined {
  return globalThis.__campusCupidIO;
}

export function emitToUser(userId: string, event: string, payload: unknown): void {
  const io = getIO();
  if (!io) return;
  io.to(`user:${userId}`).emit(event, payload);
}

export function emitToConversation(conversationId: string, event: string, payload: unknown): void {
  const io = getIO();
  if (!io) return;
  io.to(`conversation:${conversationId}`).emit(event, payload);
}
