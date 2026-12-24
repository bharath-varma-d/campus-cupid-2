import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { getBlockedUserIds, serializePublicProfile } from "@/lib/profile-helper";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    const session = await requireAuth();
    const blockedIds = await getBlockedUserIds(session.userId);

    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ userAId: session.userId }, { userBId: session.userId }],
        match: { status: "ACTIVE" },
      },
      include: {
        match: { select: { id: true, mode: true, compatibilityScore: true, status: true } },
        userA: {
          include: {
            profile: true,
            photos: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
            userInterests: { include: { interest: true } },
          },
        },
        userB: {
          include: {
            profile: true,
            photos: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
            userInterests: { include: { interest: true } },
          },
        },
        messages: {
          where: {
            senderId: { not: session.userId },
            readAt: null,
            deletedForAll: false,
          },
          select: { id: true },
        },
      },
      orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
    });

    const formatted = conversations
      .map((c) => {
        const partner = c.userAId === session.userId ? c.userB : c.userA;
        if (!partner.profile || blockedIds.has(partner.id) || partner.status !== "ACTIVE") {
          return null;
        }
        return {
          id: c.id,
          matchId: c.match.id,
          mode: c.match.mode,
          compatibilityScore: c.match.compatibilityScore,
          lastMessageAt: c.lastMessageAt,
          lastMessagePreview: c.lastMessagePreview,
          unreadCount: c.messages.length,
          partner: serializePublicProfile({ ...partner, profile: partner.profile }),
        };
      })
      .filter(Boolean);

    return NextResponse.json({ conversations: formatted });
  } catch (err) {
    return handleApiError(err);
  }
}
