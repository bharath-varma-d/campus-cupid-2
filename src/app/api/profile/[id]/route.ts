import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import {
  getBlockedUserIds,
  serializePublicProfile,
  toMatchableProfile,
  toMatchPreferences,
} from "@/lib/profile-helper";
import { computeCompatibilitySmart } from "@/lib/matching";
import { createNotification } from "@/lib/notifications";
import { handleApiError } from "@/lib/api-utils";
import { sortPairIds } from "@/lib/utils";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id: targetUserId } = await context.params;
    const url = new URL(request.url);
    const mode = url.searchParams.get("mode") === "FRIENDSHIP" ? "FRIENDSHIP" : "DATING";

    const isOwner = targetUserId === session.userId;
    if (!isOwner) {
      const blockedIds = await getBlockedUserIds(session.userId);
      if (blockedIds.has(targetUserId)) {
        return NextResponse.json({ error: "Profile not available" }, { status: 404 });
      }
    }

    const [me, target] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.userId },
        include: {
          profile: true,
          preferences: true,
          userInterests: { include: { interest: true } },
        },
      }),
      prisma.user.findUnique({
        where: { id: targetUserId },
        include: {
          profile: true,
          preferences: true,
          photos: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
          userInterests: { include: { interest: true } },
        },
      }),
    ]);

    if (!target || !target.profile || target.status !== "ACTIVE") {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    // Respect discovery opt-out for non-matched strangers
    const [aId, bId] = sortPairIds(session.userId, targetUserId);
    const activeMatch = !isOwner
      ? await prisma.match.findFirst({
          where: { userAId: aId, userBId: bId, status: "ACTIVE" },
          include: { conversation: { select: { id: true } } },
        })
      : null;

    if (!isOwner && !target.profile.discoverable && !activeMatch && session.role !== "ADMIN") {
      return NextResponse.json({ error: "This user has paused discovery." }, { status: 403 });
    }

    const serialized = serializePublicProfile(
      {
        ...target,
        profile: target.profile,
      },
      isOwner
    );

    let compatibility = null;
    if (!isOwner && me?.profile && serialized.showCompatibility) {
      compatibility = await computeCompatibilitySmart(
        toMatchableProfile({ ...me, profile: me.profile }),
        toMatchableProfile({ ...target, profile: target.profile }),
        toMatchPreferences(me.preferences),
        toMatchPreferences(target.preferences),
        mode
      );
    }

    // Subtle profile view notification (throttled to avoid spam)
    if (!isOwner && me?.profile) {
      const recentView = await prisma.notification.findFirst({
        where: {
          userId: targetUserId,
          actorId: session.userId,
          type: "PROFILE_VIEW",
          createdAt: { gte: new Date(Date.now() - 12 * 60 * 60 * 1000) },
        },
      });
      if (!recentView) {
        await createNotification({
          userId: targetUserId,
          actorId: session.userId,
          type: "PROFILE_VIEW",
          title: "New profile visit",
          body: `${me.profile.fullName} checked out your profile.`,
          link: `/profile/${session.userId}`,
        }).catch(() => {});
      }
    }

    const myLike = !isOwner
      ? await prisma.like.findFirst({
          where: { senderId: session.userId, receiverId: targetUserId, mode },
        })
      : null;

    return NextResponse.json({
      profile: serialized,
      compatibility,
      isOwner,
      myAction: myLike?.action ?? null,
      match: activeMatch
        ? {
            id: activeMatch.id,
            mode: activeMatch.mode,
            conversationId: activeMatch.conversation?.id ?? null,
          }
        : null,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
