import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  AuthError,
  SESSION_COOKIE_NAME,
  verifySessionToken,
  type SessionPayload,
} from "./session-core";

export {
  AuthError,
  SESSION_COOKIE_NAME,
  createSession,
  generateSecureToken,
  getClientIp,
  getSessionFromCookieHeader,
  hashPassword,
  hashToken,
  revokeAllUserSessions,
  revokeSession,
  verifyPassword,
  verifySessionToken,
  type SessionPayload,
} from "./session-core";

export function attachSessionCookie(response: NextResponse, token: string, expiresAt: Date): void {
  const isSecure =
    process.env.COOKIE_SECURE === "true" ||
    (process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false");

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure,
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireAuth(): Promise<SessionPayload> {
  const session = await getCurrentSession();
  if (!session) {
    throw new AuthError("Authentication required", 401);
  }
  return session;
}

export async function requireAdmin(): Promise<SessionPayload> {
  const session = await requireAuth();
  if (session.role !== "ADMIN" && session.role !== "MODERATOR") {
    throw new AuthError("Administrator access required", 403);
  }
  return session;
}
