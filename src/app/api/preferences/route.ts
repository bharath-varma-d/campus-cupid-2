import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { preferencesUpdateSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/api-utils";

export async function PATCH(request: Request) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const data = preferencesUpdateSchema.parse(body);

    const payload: Record<string, unknown> = {};
    if (data.minAge !== undefined) payload.minAge = data.minAge;
    if (data.maxAge !== undefined) payload.maxAge = data.maxAge;
    if (data.maxDistanceKm !== undefined) payload.maxDistanceKm = data.maxDistanceKm;
    if (data.preferredGenders !== undefined)
      payload.preferredGenders = JSON.stringify(data.preferredGenders);
    if (data.sameUniversityOnly !== undefined)
      payload.sameUniversityOnly = data.sameUniversityOnly;
    if (data.preferredIntentions !== undefined)
      payload.preferredIntentions = JSON.stringify(data.preferredIntentions);
    if (data.preferredFriendshipGoal !== undefined)
      payload.preferredFriendshipGoal = JSON.stringify(data.preferredFriendshipGoal);
    if (data.personalityFocus !== undefined) payload.personalityFocus = data.personalityFocus;
    if (data.emailNotifications !== undefined)
      payload.emailNotifications = data.emailNotifications;
    if (data.matchAlerts !== undefined) payload.matchAlerts = data.matchAlerts;
    if (data.messageAlerts !== undefined) payload.messageAlerts = data.messageAlerts;
    if (data.likeAlerts !== undefined) payload.likeAlerts = data.likeAlerts;
    if (data.securityAlerts !== undefined) payload.securityAlerts = data.securityAlerts;
    if (data.showReadReceipts !== undefined) payload.showReadReceipts = data.showReadReceipts;

    const updated = await prisma.preference.upsert({
      where: { userId: session.userId },
      update: payload,
      create: {
        userId: session.userId,
        ...payload,
      },
    });

    return NextResponse.json({ ok: true, preferences: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
