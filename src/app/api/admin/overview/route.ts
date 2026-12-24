import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    await requireAdmin();
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsers24h,
      newUsers7d,
      suspendedUsers,
      verifiedUsers,
      totalMatches,
      datingMatches,
      friendshipMatches,
      totalMessages,
      totalLikes,
      openReports,
      pendingPhotos,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.user.count({ where: { status: { not: "DELETED" } } }),
      prisma.user.count({ where: { status: "ACTIVE", lastActiveAt: { gte: dayAgo } } }),
      prisma.user.count({ where: { createdAt: { gte: weekAgo } } }),
      prisma.user.count({ where: { status: "SUSPENDED" } }),
      prisma.user.count({ where: { campusVerified: true } }),
      prisma.match.count({ where: { status: "ACTIVE" } }),
      prisma.match.count({ where: { status: "ACTIVE", mode: "DATING" } }),
      prisma.match.count({ where: { status: "ACTIVE", mode: "FRIENDSHIP" } }),
      prisma.message.count({ where: { deletedForAll: false } }),
      prisma.like.count({ where: { action: { in: ["LIKE", "SUPER_LIKE"] } } }),
      prisma.report.count({ where: { status: { in: ["OPEN", "IN_REVIEW"] } } }),
      prisma.photo.count({ where: { moderationStatus: "PENDING" } }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 12,
        include: {
          actor: { select: { email: true, profile: { select: { fullName: true } } } },
        },
      }),
    ]);

    const profiles = await prisma.profile.findMany({
      where: { user: { status: { not: "DELETED" } } },
      select: { university: true, datingEnabled: true, friendshipEnabled: true },
    });

    const universityBreakdownMap = new Map<string, number>();
    let datingOptIn = 0;
    let friendshipOptIn = 0;
    for (const p of profiles) {
      universityBreakdownMap.set(
        p.university,
        (universityBreakdownMap.get(p.university) ?? 0) + 1
      );
      if (p.datingEnabled) datingOptIn += 1;
      if (p.friendshipEnabled) friendshipOptIn += 1;
    }

    const universityBreakdown = Array.from(universityBreakdownMap.entries())
      .map(([university, count]) => ({ university, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return NextResponse.json({
      metrics: {
        totalUsers,
        activeUsers24h,
        newUsers7d,
        suspendedUsers,
        verifiedUsers,
        totalMatches,
        datingMatches,
        friendshipMatches,
        totalMessages,
        totalLikes,
        openReports,
        pendingPhotos,
        datingOptIn,
        friendshipOptIn,
      },
      universityBreakdown,
      recentAuditLogs,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
