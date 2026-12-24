import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { sanitizeText } from "@/lib/utils";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    await requireAdmin();
    const photos = await prisma.photo.findMany({
      where: { moderationStatus: { in: ["PENDING", "REJECTED"] } },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            profile: { select: { fullName: true, university: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    });
    return NextResponse.json({ photos });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const photoId = typeof body?.photoId === "string" ? body.photoId : "";
    const decision = body?.decision === "APPROVED" ? "APPROVED" : "REJECTED";
    const note = typeof body?.note === "string" ? sanitizeText(body.note) : "";

    const photo = await prisma.photo.update({
      where: { id: photoId },
      data: { moderationStatus: decision, moderationNote: note || null },
    });

    await createNotification({
      userId: photo.userId,
      type: "MODERATION",
      title: decision === "APPROVED" ? "Photo approved" : "Photo removed from public view",
      body:
        decision === "APPROVED"
          ? "Your profile photograph passed moderation and is now visible."
          : note || "One of your uploaded photos did not meet community guidelines.",
      link: "/profile/edit",
    });

    await prisma.auditLog.create({
      data: {
        actorId: admin.userId,
        action: `PHOTO_${decision}`,
        targetType: "PHOTO",
        targetId: photoId,
        details: JSON.stringify({ note }),
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
