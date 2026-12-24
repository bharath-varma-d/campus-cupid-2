import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAdmin, revokeAllUserSessions } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { handleApiError } from "@/lib/api-utils";
import { sanitizeText } from "@/lib/utils";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") || "").trim();
    const status = url.searchParams.get("status");

    const users = await prisma.user.findMany({
      where: {
        status: status && ["ACTIVE", "SUSPENDED"].includes(status) ? status : { not: "DELETED" },
        ...(q
          ? {
              OR: [
                { email: { contains: q } },
                { profile: { fullName: { contains: q } } },
                { profile: { university: { contains: q } } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        suspendedReason: true,
        emailVerified: true,
        campusVerified: true,
        isOnline: true,
        isDemo: true,
        lastActiveAt: true,
        createdAt: true,
        profile: {
          select: {
            fullName: true,
            age: true,
            avatarUrl: true,
            university: true,
            department: true,
            activeMode: true,
          },
        },
        _count: {
          select: { reportsReceived: true, sentMessages: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ users });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const userId = typeof body?.userId === "string" ? body.userId : "";
    const action = typeof body?.action === "string" ? body.action : "";
    const reason = typeof body?.reason === "string" ? sanitizeText(body.reason) : "";

    if (!userId || !action) {
      return NextResponse.json({ error: "userId and action are required" }, { status: 400 });
    }

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });
    if (target.role === "ADMIN" && action === "SUSPEND") {
      return NextResponse.json({ error: "Cannot suspend an administrator." }, { status: 400 });
    }

    if (action === "SUSPEND") {
      await prisma.user.update({
        where: { id: userId },
        data: { status: "SUSPENDED", suspendedReason: reason || "Community guideline violation" },
      });
      await revokeAllUserSessions(userId);
    } else if (action === "UNSUSPEND") {
      await prisma.user.update({
        where: { id: userId },
        data: { status: "ACTIVE", suspendedReason: null, suspendedUntil: null },
      });
      await createNotification({
        userId,
        type: "MODERATION",
        title: "Account reinstated",
        body: "Your Campus Cupid account access has been restored.",
      });
    } else if (action === "VERIFY_CAMPUS") {
      await prisma.user.update({
        where: { id: userId },
        data: { campusVerified: true, emailVerified: true, emailVerifiedAt: new Date() },
      });
      await createNotification({
        userId,
        type: "MODERATION",
        title: "Campus Verified badge granted!",
        body: "An administrator verified your campus student status.",
        link: "/profile/edit",
      });
    } else if (action === "REVOKE_VERIFY") {
      await prisma.user.update({
        where: { id: userId },
        data: { campusVerified: false },
      });
    } else {
      return NextResponse.json({ error: "Unsupported admin action" }, { status: 400 });
    }

    await prisma.auditLog.create({
      data: {
        actorId: admin.userId,
        action: `USER_${action}`,
        targetType: "USER",
        targetId: userId,
        details: JSON.stringify({ reason }),
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
