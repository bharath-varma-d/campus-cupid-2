import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { deleteStoredPhoto, saveProfilePhoto } from "@/lib/storage";
import { sanitizeText } from "@/lib/utils";
import { handleApiError } from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    const session = await requireAuth();
    const maxPhotos = Number(process.env.MAX_PHOTOS_PER_USER || "6");

    const count = await prisma.photo.count({ where: { userId: session.userId } });
    if (count >= maxPhotos) {
      return NextResponse.json(
        { error: `You can upload up to ${maxPhotos} profile photos.` },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const captionRaw = formData.get("caption");
    const setPrimary = formData.get("isPrimary") === "true" || count === 0;

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
    }

    const stored = await saveProfilePhoto(file, session.userId);
    const caption = typeof captionRaw === "string" ? sanitizeText(captionRaw).slice(0, 120) : null;

    if (setPrimary) {
      await prisma.photo.updateMany({
        where: { userId: session.userId },
        data: { isPrimary: false },
      });
    }

    const requireModeration = process.env.PHOTO_MODERATION_REQUIRED === "true";
    const moderationStatus = requireModeration ? "PENDING" : "APPROVED";

    const photo = await prisma.photo.create({
      data: {
        userId: session.userId,
        url: stored.url,
        storageKey: stored.storageKey,
        caption,
        sortOrder: count,
        isPrimary: setPrimary && !requireModeration,
        moderationStatus,
      },
    });

    if (setPrimary && !requireModeration) {
      await prisma.profile.update({
        where: { userId: session.userId },
        data: { avatarUrl: stored.url },
      });
    }

    return NextResponse.json({ photo }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && /JPEG|MB|valid image/i.test(err.message)) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const photoId = typeof body?.photoId === "string" ? body.photoId : "";

    const photo = await prisma.photo.findFirst({
      where: { id: photoId, userId: session.userId },
    });
    if (!photo) {
      return NextResponse.json({ error: "Photo not found" }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.photo.updateMany({
        where: { userId: session.userId },
        data: { isPrimary: false },
      }),
      prisma.photo.update({
        where: { id: photo.id },
        data: { isPrimary: true },
      }),
      prisma.profile.update({
        where: { userId: session.userId },
        data: { avatarUrl: photo.url },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await requireAuth();
    const url = new URL(request.url);
    const photoId = url.searchParams.get("id");
    if (!photoId) {
      return NextResponse.json({ error: "Photo id is required" }, { status: 400 });
    }

    const photo = await prisma.photo.findFirst({
      where: { id: photoId, userId: session.userId },
    });
    if (!photo) {
      return NextResponse.json({ error: "Photo not found" }, { status: 404 });
    }

    await prisma.photo.delete({ where: { id: photo.id } });
    await deleteStoredPhoto(photo.storageKey);

    if (photo.isPrimary) {
      const nextPrimary = await prisma.photo.findFirst({
        where: { userId: session.userId },
        orderBy: { sortOrder: "asc" },
      });
      if (nextPrimary) {
        await prisma.photo.update({
          where: { id: nextPrimary.id },
          data: { isPrimary: true },
        });
      }
      await prisma.profile.update({
        where: { userId: session.userId },
        data: { avatarUrl: nextPrimary?.url ?? null },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
