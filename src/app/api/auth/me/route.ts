import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentSession } from "@/lib/auth";
import { parseStringArray, parseVisibility, safeJsonParse } from "@/lib/utils";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        emailVerified: true,
        campusVerified: true,
        dateOfBirth: true,
        isOnline: true,
        lastActiveAt: true,
        createdAt: true,
        profile: true,
        preferences: true,
        photos: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        userInterests: { include: { interest: true } },
      },
    });

    if (!user || !user.profile) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    const [unreadNotifications, unreadMessages] = await Promise.all([
      prisma.notification.count({ where: { userId: user.id, isRead: false } }),
      prisma.message.count({
        where: {
          senderId: { not: user.id },
          readAt: null,
          deletedForAll: false,
          conversation: {
            OR: [{ userAId: user.id }, { userBId: user.id }],
            match: { status: "ACTIVE" },
          },
        },
      }),
    ]);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified,
        campusVerified: user.campusVerified,
        isOnline: user.isOnline,
        lastActiveAt: user.lastActiveAt,
        createdAt: user.createdAt,
        unreadNotifications,
        unreadMessages,
        profile: {
          ...user.profile,
          hobbies: parseStringArray(user.profile.hobbies),
          favouriteMusic: parseStringArray(user.profile.favouriteMusic),
          favouriteMovies: parseStringArray(user.profile.favouriteMovies),
          favouriteSports: parseStringArray(user.profile.favouriteSports),
          personalityTraits: parseStringArray(user.profile.personalityTraits),
          lifestyle: safeJsonParse<Record<string, string>>(user.profile.lifestyle, {}),
          visibilitySettings: parseVisibility(user.profile.visibilitySettings),
        },
        preferences: user.preferences
          ? {
              ...user.preferences,
              preferredGenders: parseStringArray(user.preferences.preferredGenders),
              preferredIntentions: parseStringArray(user.preferences.preferredIntentions),
              preferredFriendshipGoal: parseStringArray(user.preferences.preferredFriendshipGoal),
            }
          : null,
        photos: user.photos,
        interests: user.userInterests.map((ui) => ui.interest),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
