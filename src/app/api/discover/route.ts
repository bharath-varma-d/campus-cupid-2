import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import {
  getBlockedUserIds,
  serializePublicProfile,
  toMatchableProfile,
  toMatchPreferences,
} from "@/lib/profile-helper";
import { computeCompatibility } from "@/lib/matching";
import { parseStringArray } from "@/lib/utils";
import { handleApiError } from "@/lib/api-utils";

export async function GET(request: Request) {
  try {
    const session = await requireAuth();
    const url = new URL(request.url);

    const mode = url.searchParams.get("mode") === "FRIENDSHIP" ? "FRIENDSHIP" : "DATING";
    const search = (url.searchParams.get("q") || "").trim().toLowerCase();
    const minAgeParam = Number(url.searchParams.get("minAge") || "0");
    const maxAgeParam = Number(url.searchParams.get("maxAge") || "0");
    const university = (url.searchParams.get("university") || "").trim().toLowerCase();
    const department = (url.searchParams.get("department") || "").trim().toLowerCase();
    const location = (url.searchParams.get("location") || "").trim().toLowerCase();
    const interest = (url.searchParams.get("interest") || "").trim().toLowerCase();
    const intention = (url.searchParams.get("intention") || "").trim();
    const friendshipGoal = (url.searchParams.get("friendshipGoal") || "").trim();
    const includeSeen = url.searchParams.get("includeSeen") === "true";

    const me = await prisma.user.findUnique({
      where: { id: session.userId },
      include: {
        profile: true,
        preferences: true,
        userInterests: { include: { interest: true } },
      },
    });

    if (!me || !me.profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const blockedIds = await getBlockedUserIds(session.userId);
    blockedIds.add(session.userId);

    const existingLikes = await prisma.like.findMany({
      where: { senderId: session.userId, mode },
      select: { receiverId: true },
    });
    const excludedIds = new Set(blockedIds);
    if (!includeSeen) {
      for (const l of existingLikes) excludedIds.add(l.receiverId);
    }

    const candidates = await prisma.user.findMany({
      where: {
        id: { notIn: Array.from(excludedIds) },
        status: "ACTIVE",
        role: "USER",
        profile: {
          discoverable: true,
          isOnboarded: true,
          ...(mode === "DATING" ? { datingEnabled: true } : { friendshipEnabled: true }),
        },
      },
      include: {
        profile: true,
        preferences: true,
        photos: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        userInterests: { include: { interest: true } },
      },
      take: 100,
    });

    const myMatchable = toMatchableProfile({ ...me, profile: me.profile });
    const myPrefs = toMatchPreferences(me.preferences);
    const minAge = minAgeParam >= 18 ? minAgeParam : me.preferences?.minAge ?? 18;
    const maxAge = maxAgeParam >= 18 ? maxAgeParam : me.preferences?.maxAge ?? 99;
    const prefGenders = parseStringArray(me.preferences?.preferredGenders);

    const results = candidates
      .filter((c) => {
        const p = c.profile!;
        if (p.age < minAge || p.age > maxAge) return false;

        // Apply gender preference gently in Dating mode unless overridden by explicit search
        if (
          mode === "DATING" &&
          !search &&
          prefGenders.length > 0 &&
          !prefGenders.includes("ALL") &&
          !prefGenders.includes(p.gender)
        ) {
          return false;
        }

        if (me.preferences?.sameUniversityOnly && !university) {
          if (p.university.toLowerCase() !== me.profile!.university.toLowerCase()) return false;
        }

        if (university && !p.university.toLowerCase().includes(university)) return false;
        if (department && !p.department.toLowerCase().includes(department)) return false;
        if (
          location &&
          !p.location.toLowerCase().includes(location) &&
          !p.city.toLowerCase().includes(location)
        ) {
          return false;
        }
        if (intention && intention !== "ALL" && p.relationshipIntention !== intention) return false;
        if (friendshipGoal && friendshipGoal !== "ALL" && p.friendshipPreference !== friendshipGoal)
          return false;

        if (interest) {
          const hasInt = c.userInterests.some(
            (ui) =>
              ui.interest.name.toLowerCase().includes(interest) ||
              ui.interest.slug.toLowerCase().includes(interest)
          );
          if (!hasInt) return false;
        }

        if (search) {
          const haystack = [
            p.fullName,
            p.university,
            p.course,
            p.department,
            p.bio,
            p.city,
            p.location,
            ...c.userInterests.map((ui) => ui.interest.name),
          ]
            .join(" ")
            .toLowerCase();
          if (!haystack.includes(search)) return false;
        }

        return true;
      })
      .map((candidate) => {
        const compat = computeCompatibility(
          myMatchable,
          toMatchableProfile({ ...candidate, profile: candidate.profile! }),
          myPrefs,
          toMatchPreferences(candidate.preferences),
          mode
        );
        return {
          profile: serializePublicProfile({ ...candidate, profile: candidate.profile! }),
          compatibility: compat,
        };
      })
      .sort((a, b) => b.compatibility.score - a.compatibility.score);

    // Collect distinct filter options from active campus directory
    const allUniversities = Array.from(
      new Set(candidates.map((c) => c.profile?.university).filter(Boolean) as string[])
    ).sort();
    const allDepartments = Array.from(
      new Set(candidates.map((c) => c.profile?.department).filter(Boolean) as string[])
    ).sort();

    return NextResponse.json({
      mode,
      profiles: results,
      filters: {
        universities: allUniversities,
        departments: allDepartments,
      },
      total: results.length,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
