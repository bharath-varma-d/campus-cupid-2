import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { blockSchema } from "@/lib/validation";
import { sanitizeText, sortPairIds } from "@/lib/utils";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    const session = await requireAuth();
    const blocks = await prisma.block.findMany({
      where: { blockerId: session.userId },
      include: {
        blocked: {
          select: {
            id: true,
            profile: { select: { fullName: true, avatarUrl: true, university: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      blocks: blocks.map((b) => ({
        id: b.id,
        blockedUserId: b.blockedId,
        reason: b.reason,
        createdAt: b.createdAt,
        fullName: b.blocked.profile?.fullName ?? "Removed User",
        avatarUrl: b.blocked.profile?.avatarUrl ?? null,
        university: b.blocked.profile?.university ?? null,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const { blockedUserId, reason } = blockSchema.parse(body);

    if (blockedUserId === session.userId) {
      return NextResponse.json({ error: "You cannot block yourself." }, { status: 400 });
    }

    const [aId, bId] = sortPairIds(session.userId, blockedUserId);

    await prisma.$transaction([
      prisma.block.upsert({
        where: {
          blockerId_blockedId: { blockerId: session.userId, blockedId: blockedUserId },
        },
        update: { reason: reason ? sanitizeText(reason) : null },
        create: {
          blockerId: session.userId,
          blockedId: blockedUserId,
          reason: reason ? sanitizeText(reason) : null,
        },
      }),
      prisma.match.updateMany({
        where: { userAId: aId, userBId: bId, status: "ACTIVE" },
        data: { status: "BLOCKED", unmatchedById: session.userId, unmatchedAt: new Date() },
      }),
    ]);

    return NextResponse.json({ ok: true, message: "User blocked successfully." });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await requireAuth();
    const url = new URL(request.url);
    const blockedUserId = url.searchParams.get("userId");
    if (!blockedUserId) {
      return NextResponse.json({ error: "userId query param required" }, { status: 400 });
    }

    await prisma.block.deleteMany({
      where: { blockerId: session.userId, blockedId: blockedUserId },
    });

    return NextResponse.json({ ok: true, message: "User unblocked." });
  } catch (err) {
    return handleApiError(err);
  }
}
