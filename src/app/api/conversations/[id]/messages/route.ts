import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { messageSchema } from "@/lib/validation";
import { getBlockedUserIds, serializePublicProfile } from "@/lib/profile-helper";
import { createNotification } from "@/lib/notifications";
import { emitToConversation, emitToUser } from "@/lib/realtime";
import { sanitizeText } from "@/lib/utils";
import { handleApiError } from "@/lib/api-utils";

async function authorizeConversation(conversationId: string, userId: string) {
  const conv = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      match: true,
      userA: {
        include: {
          profile: true,
          preferences: true,
          photos: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
          userInterests: { include: { interest: true } },
        },
      },
      userB: {
        include: {
          profile: true,
          preferences: true,
          photos: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
          userInterests: { include: { interest: true } },
        },
      },
    },
  });

  if (!conv) return { error: "Conversation not found", status: 404 as const };
  if (conv.userAId !== userId && conv.userBId !== userId) {
    return { error: "You do not have access to this conversation", status: 403 as const };
  }
  if (conv.match.status !== "ACTIVE") {
    return { error: "This match is no longer active", status: 403 as const };
  }

  const partner = conv.userAId === userId ? conv.userB : conv.userA;
  const blocked = await getBlockedUserIds(userId);
  if (blocked.has(partner.id)) {
    return { error: "Messaging is unavailable for this user", status: 403 as const };
  }

  return { conv, partner };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id: conversationId } = await context.params;
    const authz = await authorizeConversation(conversationId, session.userId);
    if ("error" in authz) {
      return NextResponse.json({ error: authz.error }, { status: authz.status });
    }

    const { conv, partner } = authz;
    const now = new Date();

    // Mark incoming messages as read (if user allows read receipts)
    const mePref = await prisma.preference.findUnique({ where: { userId: session.userId } });
    const allowReceipts = mePref?.showReadReceipts ?? true;

    const unreadIds = await prisma.message.findMany({
      where: {
        conversationId,
        senderId: { not: session.userId },
        readAt: null,
        deletedForAll: false,
      },
      select: { id: true },
    });

    if (unreadIds.length > 0 && allowReceipts) {
      await prisma.message.updateMany({
        where: { id: { in: unreadIds.map((m) => m.id) } },
        data: { readAt: now },
      });
      emitToConversation(conversationId, "messages:read", {
        conversationId,
        readerId: session.userId,
        readAt: now.toISOString(),
      });
    }

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "asc" },
      take: 250,
    });

    const filtered = messages
      .filter((m) => !(m.deletedBySender && m.senderId === session.userId))
      .map((m) => ({
        id: m.id,
        conversationId: m.conversationId,
        senderId: m.senderId,
        content: m.deletedForAll ? "Message deleted" : m.content,
        messageType: m.messageType,
        readAt: m.readAt,
        deletedForAll: m.deletedForAll,
        createdAt: m.createdAt,
      }));

    return NextResponse.json({
      conversation: {
        id: conv.id,
        matchId: conv.match.id,
        mode: conv.match.mode,
        compatibilityScore: conv.match.compatibilityScore,
        partner: partner.profile
          ? serializePublicProfile({ ...partner, profile: partner.profile })
          : null,
      },
      messages: filtered,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const rl = await checkRateLimit(`msg:${session.userId}`, 90, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "You're sending messages too quickly. Please pause a moment." },
        { status: 429 }
      );
    }

    const { id: conversationId } = await context.params;
    const authz = await authorizeConversation(conversationId, session.userId);
    if ("error" in authz) {
      return NextResponse.json({ error: authz.error }, { status: authz.status });
    }

    const { conv, partner } = authz;
    const body = await request.json();
    const parsed = messageSchema.parse(body);
    const cleanContent = sanitizeText(parsed.content);
    if (!cleanContent) {
      return NextResponse.json({ error: "Message cannot be empty." }, { status: 400 });
    }

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: session.userId,
        content: cleanContent,
        messageType: parsed.messageType,
      },
    });

    const preview = cleanContent.length > 90 ? `${cleanContent.slice(0, 87)}…` : cleanContent;
    await prisma.conversation.update({
      where: { id: conversationId },
      data: {
        lastMessageAt: message.createdAt,
        lastMessagePreview: preview,
      },
    });

    const dto = {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      content: message.content,
      messageType: message.messageType,
      readAt: message.readAt,
      deletedForAll: false,
      createdAt: message.createdAt,
    };

    emitToConversation(conversationId, "message:new", dto);
    emitToUser(partner.id, "conversation:updated", {
      conversationId,
      lastMessageAt: message.createdAt.toISOString(),
      lastMessagePreview: preview,
      senderId: session.userId,
    });

    const me = conv.userAId === session.userId ? conv.userA : conv.userB;
    await createNotification({
      userId: partner.id,
      actorId: session.userId,
      type: "MESSAGE",
      title: `New message from ${me.profile?.fullName ?? "a match"}`,
      body: preview,
      link: `/chat/${conversationId}`,
    });

    return NextResponse.json({ message: dto }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
