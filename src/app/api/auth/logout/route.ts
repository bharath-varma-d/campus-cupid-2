import { NextResponse } from "next/server";
import { clearSessionCookie, getCurrentSession, revokeSession } from "@/lib/auth";
import prisma from "@/lib/db";

export async function POST() {
  try {
    const session = await getCurrentSession();
    if (session) {
      await revokeSession(session.sessionId);
      await prisma.user
        .update({
          where: { id: session.userId },
          data: { isOnline: false, lastActiveAt: new Date() },
        })
        .catch(() => {});
    }
  } catch {
    // Always clear cookie even if session lookup fails
  }
  const response = NextResponse.json({ ok: true });
  clearSessionCookie(response);
  return response;
}
