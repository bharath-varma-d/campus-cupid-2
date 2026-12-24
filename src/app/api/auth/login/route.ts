import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import {
  attachSessionCookie,
  createSession,
  getClientIp,
  verifyPassword,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const body = await request.json();
    const parsed = loginSchema.parse(body);

    const rl = await checkRateLimit(`login:${ip}:${parsed.email}`, 12, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait 15 minutes and try again." },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.email },
      include: { profile: true },
    });

    if (!user || user.status === "DELETED") {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (user.status === "SUSPENDED") {
      if (!user.suspendedUntil || user.suspendedUntil > new Date()) {
        return NextResponse.json(
          {
            error: user.suspendedReason
              ? `Account suspended: ${user.suspendedReason}`
              : "Your account is currently suspended. Contact safety support for details.",
          },
          { status: 403 }
        );
      }
      await prisma.user.update({
        where: { id: user.id },
        data: { status: "ACTIVE", suspendedReason: null, suspendedUntil: null },
      });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastActiveAt: new Date() },
    });

    const { token, expiresAt } = await createSession(
      { id: user.id, role: user.role, email: user.email },
      { userAgent: request.headers.get("user-agent"), ipAddress: ip }
    );

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified,
        campusVerified: user.campusVerified,
        isOnboarded: user.profile?.isOnboarded ?? false,
        fullName: user.profile?.fullName ?? "",
        avatarUrl: user.profile?.avatarUrl ?? null,
        activeMode: user.profile?.activeMode ?? "DATING",
      },
    });

    attachSessionCookie(response, token, expiresAt);
    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
