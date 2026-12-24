import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { getBlockedUserIds, serializePublicProfile } from "@/lib/profile-helper";
import { safeJsonParse } from "@/lib/utils";
import { handleApiError } from "@/lib/api-utils";

export async function GET(request: Request) {
  try {
    const session = await requireAuth();
    const url = new URL(request.url);
    const modeFilter = url.searchParams.get("mode");
    const blockedIds = await getBlockedUserIds(session.userId);

    const matches = await prisma.match.findMany({
      where: {
        status: "ACTIVE",
        OR: [{ userAId: session.userId }, { userBId: session.userId }],
        ...(modeFilter === "DATING" || modeFilter === "FRIENDSHIP"
          ? { mode: modeFilter }
          : {}),
      },
      include: {
        conversation: {
          select: { id: true, lastMessageAt: true, lastMessagePreview: true },
        },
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
      },
      orderBy: { createdAt: "desc" },
    });

    const formatted = matches
      .map((m) => {
        const partnerUser = m.userAId === session.userId ? m.userB : m.userA;
        if (!partnerUser.profile || blockedIds.has(partnerUser.id) || partnerUser.status !== "ACTIVE") {
          return null;
        }
        return {
          id: m.id,
          mode: m.mode,
          compatibilityScore: m.compatibilityScore,
          explanations: safeJsonParse<Array<{ category: string; label: string }>>(
            m.explanations,
            []
          ),
          createdAt: m.createdAt,
          conversationId: m.conversation?.id ?? null,
          lastMessageAt: m.conversation?.lastMessageAt ?? null,
          lastMessagePreview: m.conversation?.lastMessagePreview ?? null,
          partner: serializePublicProfile({ ...partnerUser, profile: partnerUser.profile }),
        };
      })
      .filter(Boolean);

    return NextResponse.json({ matches: formatted });
  } catch (err) {
    return handleApiError(err);
  }
}
