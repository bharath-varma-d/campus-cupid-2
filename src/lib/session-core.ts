import crypto from "crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import prisma from "./db";

export const SESSION_COOKIE_NAME = "cc_session";
const BCRYPT_ROUNDS = 12;

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET must be set and at least 32 characters in production.");
    }
    // Stable development-only fallback derived at runtime; never used in production.
    return new TextEncoder().encode("dev-only-campus-cupid-ephemeral-key-change-me-in-env-123456");
  }
  return new TextEncoder().encode(secret);
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export interface SessionPayload {
  userId: string;
  sessionId: string;
  role: string;
  email: string;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export async function createSession(
  user: { id: string; role: string; email: string },
  meta?: { userAgent?: string | null; ipAddress?: string | null }
): Promise<{ token: string; expiresAt: Date; sessionId: string }> {
  const maxAgeDays = Number(process.env.SESSION_MAX_AGE_DAYS || "14");
  const expiresAt = new Date(Date.now() + maxAgeDays * 24 * 60 * 60 * 1000);
  const rawNonce = generateSecureToken(24);
  const tokenHash = hashToken(rawNonce);

  const session = await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash,
      userAgent: meta?.userAgent?.slice(0, 255) ?? null,
      ipAddress: meta?.ipAddress?.slice(0, 64) ?? null,
      expiresAt,
    },
  });

  const jwt = await new SignJWT({
    sub: user.id,
    sid: session.id,
    role: user.role,
    email: user.email,
    nonce: rawNonce,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(getJwtSecret());

  return { token: jwt, expiresAt, sessionId: session.id };
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), { algorithms: ["HS256"] });
    const userId = typeof payload.sub === "string" ? payload.sub : null;
    const sessionId = typeof payload.sid === "string" ? payload.sid : null;
    const nonce = typeof payload.nonce === "string" ? payload.nonce : null;
    if (!userId || !sessionId || !nonce) return null;

    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        user: {
          select: { id: true, email: true, role: true, status: true, suspendedUntil: true },
        },
      },
    });

    if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
    if (session.tokenHash !== hashToken(nonce)) return null;
    if (session.user.status === "DELETED") return null;
    if (session.user.status === "SUSPENDED") {
      if (!session.user.suspendedUntil || session.user.suspendedUntil > new Date()) {
        return null;
      }
      await prisma.user.update({
        where: { id: session.user.id },
        data: { status: "ACTIVE", suspendedReason: null, suspendedUntil: null },
      });
    }

    return {
      userId: session.user.id,
      sessionId: session.id,
      role: session.user.role,
      email: session.user.email,
    };
  } catch {
    return null;
  }
}

export async function getSessionFromCookieHeader(
  cookieHeader?: string | null
): Promise<SessionPayload | null> {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";").map((p) => p.trim());
  const match = parts.find((p) => p.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!match) return null;
  const raw = decodeURIComponent(match.slice(SESSION_COOKIE_NAME.length + 1));
  return verifySessionToken(raw);
}

export async function revokeSession(sessionId: string): Promise<void> {
  await prisma.session.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "127.0.0.1";
}
