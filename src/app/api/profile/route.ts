import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { clearSessionCookie, requireAuth, revokeAllUserSessions } from "@/lib/auth";
import { profileUpdateSchema } from "@/lib/validation";
import { parseVisibility, sanitizeText } from "@/lib/utils";
import { handleApiError } from "@/lib/api-utils";

export async function PATCH(request: Request) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const data = profileUpdateSchema.parse(body);

    const existing = await prisma.profile.findUnique({
      where: { userId: session.userId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const updatePayload: Record<string, unknown> = {};
    if (data.fullName !== undefined) updatePayload.fullName = sanitizeText(data.fullName);
    if (data.gender !== undefined) updatePayload.gender = data.gender;
    if (data.pronouns !== undefined)
      updatePayload.pronouns = data.pronouns ? sanitizeText(data.pronouns) : null;
    if (data.university !== undefined) updatePayload.university = sanitizeText(data.university);
    if (data.course !== undefined) updatePayload.course = sanitizeText(data.course);
    if (data.department !== undefined) updatePayload.department = sanitizeText(data.department);
    if (data.yearOfStudy !== undefined) updatePayload.yearOfStudy = sanitizeText(data.yearOfStudy);
    if (data.location !== undefined) updatePayload.location = sanitizeText(data.location);
    if (data.city !== undefined) updatePayload.city = sanitizeText(data.city);
    if (data.bio !== undefined) updatePayload.bio = sanitizeText(data.bio);
    if (data.hobbies !== undefined)
      updatePayload.hobbies = JSON.stringify(data.hobbies.map(sanitizeText));
    if (data.favouriteMusic !== undefined)
      updatePayload.favouriteMusic = JSON.stringify(data.favouriteMusic.map(sanitizeText));
    if (data.favouriteMovies !== undefined)
      updatePayload.favouriteMovies = JSON.stringify(data.favouriteMovies.map(sanitizeText));
    if (data.favouriteSports !== undefined)
      updatePayload.favouriteSports = JSON.stringify(data.favouriteSports.map(sanitizeText));
    if (data.personalityTraits !== undefined)
      updatePayload.personalityTraits = JSON.stringify(data.personalityTraits.map(sanitizeText));
    if (data.lifestyle !== undefined) updatePayload.lifestyle = JSON.stringify(data.lifestyle);
    if (data.relationshipIntention !== undefined)
      updatePayload.relationshipIntention = data.relationshipIntention;
    if (data.friendshipPreference !== undefined)
      updatePayload.friendshipPreference = data.friendshipPreference;
    if (data.datingEnabled !== undefined) updatePayload.datingEnabled = data.datingEnabled;
    if (data.friendshipEnabled !== undefined)
      updatePayload.friendshipEnabled = data.friendshipEnabled;
    if (data.activeMode !== undefined) updatePayload.activeMode = data.activeMode;
    if (data.isOnboarded !== undefined) updatePayload.isOnboarded = data.isOnboarded;
    if (data.discoverable !== undefined) updatePayload.discoverable = data.discoverable;
    if (data.promptQuestion !== undefined)
      updatePayload.promptQuestion = data.promptQuestion
        ? sanitizeText(data.promptQuestion)
        : null;
    if (data.promptAnswer !== undefined)
      updatePayload.promptAnswer = data.promptAnswer ? sanitizeText(data.promptAnswer) : null;
    if (data.visibilitySettings !== undefined) {
      const merged = { ...parseVisibility(existing.visibilitySettings), ...data.visibilitySettings };
      updatePayload.visibilitySettings = JSON.stringify(merged);
    }

    await prisma.profile.update({
      where: { userId: session.userId },
      data: updatePayload,
    });

    if (data.interestIds !== undefined) {
      const validInterests = await prisma.interest.findMany({
        where: { id: { in: data.interestIds } },
        select: { id: true },
      });
      await prisma.$transaction([
        prisma.userInterest.deleteMany({ where: { userId: session.userId } }),
        ...validInterests.map((i) =>
          prisma.userInterest.create({
            data: { userId: session.userId, interestId: i.id },
          })
        ),
      ]);
    }

    return NextResponse.json({ ok: true, message: "Profile updated successfully." });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE() {
  try {
    const session = await requireAuth();
    await revokeAllUserSessions(session.userId);
    // Hard delete cascades all related personal data (privacy-first account deletion)
    await prisma.user.delete({ where: { id: session.userId } });

    const response = NextResponse.json({
      ok: true,
      message: "Your account and all associated data have been permanently deleted.",
    });
    clearSessionCookie(response);
    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
