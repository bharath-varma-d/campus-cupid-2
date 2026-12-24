import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { likeSchema } from "@/lib/validation";
import {
  getBlockedUserIds,
  serializePublicProfile,
  toMatchableProfile,
  toMatchPreferences,
} from "@/lib/profile-helper";
import { computeCompatibility } from "@/lib/matching";
import { createNotification } from "@/lib/notifications";
import { emitToUser } from "@/lib/realtime";
import { sortPairIds } from "@/lib/utils";
import { handleApiError } from "@/lib/api-utils";

export async function GET(request: Request) {
  try {
    const session = await requireAuth();
    const url = new URL(request.url);
    const modeFilter = url.searchParams.get("mode");
    const blockedIds = await getBlockedUserIds(session.userId);

    const modeWhere =
      modeFilter === "DATING" || modeFilter === "FRIENDSHIP" ? { mode: modeFilter } : {};

    const [incomingRaw, sentRaw, activeMatches] = await Promise.all([
      prisma.like.findMany({
        where: {
          receiverId: session.userId,
          action: { in: ["LIKE", "SUPER_LIKE"] },
          ...modeWhere,
        },
        include: {
          sender: {
            include: {
              profile: true,
              preferences: true,
              photos: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
              userInterests: { include: { interest: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.like.findMany({
        where: {
          senderId: session.userId,
          action: { in: ["LIKE", "SUPER_LIKE"] },
          ...modeWhere,
        },
        include: {
          receiver: {
            include: {
              profile: true,
              preferences: true,
              photos: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
              userInterests: { include: { interest: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.match.findMany({
        where: {
          status: "ACTIVE",
          OR: [{ userAId: session.userId }, { userBId: session.userId }],
        },
        select: { userAId: true, userBId: true, mode: true },
      }),
    ]);

    const matchedKeys = new Set(
      activeMatches.map((m) => {
        const otherId = m.userAId === session.userId ? m.userBId : m.userAId;
        return `${otherId}:${m.mode}`;
      })
    );

    const me = await prisma.user.findUnique({
      where: { id: session.userId },
      include: {
        profile: true,
        preferences: true,
        userInterests: { include: { interest: true } },
      },
    });

    const myMatchable = me?.profile ? toMatchableProfile({ ...me, profile: me.profile }) : null;
    const myPrefs = toMatchPreferences(me?.preferences ?? null);

    const incoming = incomingRaw
      .filter(
        (l) =>
          !blockedIds.has(l.senderId) &&
          l.sender.status === "ACTIVE" &&
          l.sender.profile &&
          !matchedKeys.has(`${l.senderId}:${l.mode}`)
      )
      .map((l) => {
        const compat = myMatchable
          ? computeCompatibility(
              myMatchable,
              toMatchableProfile({ ...l.sender, profile: l.sender.profile! }),
              myPrefs,
              toMatchPreferences(l.sender.preferences),
              l.mode === "FRIENDSHIP" ? "FRIENDSHIP" : "DATING"
            )
          : null;
        return {
          id: l.id,
          mode: l.mode,
          action: l.action,
          createdAt: l.createdAt,
          profile: serializePublicProfile({ ...l.sender, profile: l.sender.profile! }),
          compatibility: compat,
        };
      });

    const sent = sentRaw
      .filter(
        (l) =>
          !blockedIds.has(l.receiverId) &&
          l.receiver.status === "ACTIVE" &&
          l.receiver.profile &&
          !matchedKeys.has(`${l.receiverId}:${l.mode}`)
      )
      .map((l) => ({
        id: l.id,
        mode: l.mode,
        action: l.action,
        createdAt: l.createdAt,
        profile: serializePublicProfile({ ...l.receiver, profile: l.receiver.profile! }),
      }));

    return NextResponse.json({ incoming, sent });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAuth();
    const rl = await checkRateLimit(`like:${session.userId}`, 120, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Daily interaction rate limit reached. Slow down and take a breather!" },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { targetUserId, mode, action } = likeSchema.parse(body);

    if (targetUserId === session.userId) {
      return NextResponse.json({ error: "You cannot like yourself." }, { status: 400 });
    }

    const blockedIds = await getBlockedUserIds(session.userId);
    if (blockedIds.has(targetUserId)) {
      return NextResponse.json({ error: "Action not permitted for this user." }, { status: 403 });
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

    if (!me?.profile || !target?.profile || target.status !== "ACTIVE") {
      return NextResponse.json({ error: "Target user not found." }, { status: 404 });
    }

    await prisma.like.upsert({
      where: {
        senderId_receiverId_mode: {
          senderId: session.userId,
          receiverId: targetUserId,
          mode,
        },
      },
      update: { action, createdAt: new Date() },
      create: {
        senderId: session.userId,
        receiverId: targetUserId,
        mode,
        action,
      },
    });

    if (action === "PASS") {
      return NextResponse.json({ ok: true, matched: false, action: "PASS" });
    }

    // Check mutual like in same mode
    const reciprocal = await prisma.like.findUnique({
      where: {
        senderId_receiverId_mode: {
          senderId: targetUserId,
          receiverId: session.userId,
          mode,
        },
      },
    });

    if (reciprocal && (reciprocal.action === "LIKE" || reciprocal.action === "SUPER_LIKE")) {
      const [userAId, userBId] = sortPairIds(session.userId, targetUserId);
      const compat = computeCompatibility(
        toMatchableProfile({ ...me, profile: me.profile }),
        toMatchableProfile({ ...target, profile: target.profile }),
        toMatchPreferences(me.preferences),
        toMatchPreferences(target.preferences),
        mode
      );

      const match = await prisma.match.upsert({
        where: { userAId_userBId_mode: { userAId, userBId, mode } },
        update: {
          status: "ACTIVE",
          unmatchedById: null,
          unmatchedAt: null,
          compatibilityScore: compat.score,
          explanations: JSON.stringify(compat.explanations),
        },
        create: {
          userAId,
          userBId,
          mode,
          compatibilityScore: compat.score,
          explanations: JSON.stringify(compat.explanations),
          status: "ACTIVE",
        },
      });

      const conversation = await prisma.conversation.upsert({
        where: { matchId: match.id },
        update: {},
        create: {
          matchId: match.id,
          userAId,
          userBId,
        },
      });

      const modeLabel = mode === "DATING" ? "Dating Mode" : "Friendship Mode";

      await Promise.all([
        createNotification({
          userId: targetUserId,
          actorId: session.userId,
          type: "MATCH",
          title: `It's a Match with ${me.profile.fullName}!`,
          body: `You matched in ${modeLabel} with ${compat.score}% compatibility estimate.`,
          link: `/chat/${conversation.id}`,
          metadata: { matchId: match.id, conversationId: conversation.id, mode },
        }),
        createNotification({
          userId: session.userId,
          actorId: targetUserId,
          type: "MATCH",
          title: `It's a Match with ${target.profile.fullName}!`,
          body: `You matched in ${modeLabel} with ${compat.score}% compatibility estimate.`,
          link: `/chat/${conversation.id}`,
          metadata: { matchId: match.id, conversationId: conversation.id, mode },
        }),
      ]);

      emitToUser(targetUserId, "match:new", {
        matchId: match.id,
        conversationId: conversation.id,
        mode,
        compatibilityScore: compat.score,
        partnerName: me.profile.fullName,
        partnerAvatar: me.profile.avatarUrl,
      });

      return NextResponse.json({
        ok: true,
        matched: true,
        action,
        match: {
          id: match.id,
          mode,
          compatibilityScore: compat.score,
          explanations: compat.explanations,
          conversationId: conversation.id,
          partner: serializePublicProfile({ ...target, profile: target.profile }),
        },
      });
    }

    // Non-mutual like notification
    await createNotification({
      userId: targetUserId,
      actorId: session.userId,
      type: action === "SUPER_LIKE" ? "SUPER_LIKE" : "LIKE",
      title:
        action === "SUPER_LIKE"
          ? mode === "FRIENDSHIP"
            ? "You received a Friendship Spark!"
            : "Someone sent you a Super Spark!"
          : "Someone liked your profile!",
      body: `${me.profile.fullName} is interested in connecting in ${
        mode === "DATING" ? "Dating Mode" : "Friendship Mode"
      }.`,
      link: "/likes",
    });

    return NextResponse.json({ ok: true, matched: false, action });
  } catch (err) {
    return handleApiError(err);
  }
}
