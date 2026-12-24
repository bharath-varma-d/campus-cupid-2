import prisma from "./db";
import { parseStringArray, parseVisibility, safeJsonParse } from "./utils";
import type { MatchableProfile, MatchPreferences } from "./matching";

export interface PublicProfileDTO {
  userId: string;
  fullName: string;
  age: number | null;
  avatarUrl: string | null;
  gender: string;
  pronouns: string | null;
  university: string | null;
  course: string | null;
  department: string | null;
  yearOfStudy: string | null;
  location: string | null;
  city: string | null;
  bio: string;
  hobbies: string[];
  favouriteMusic: string[];
  favouriteMovies: string[];
  favouriteSports: string[];
  personalityTraits: string[];
  lifestyle: Record<string, string>;
  relationshipIntention: string;
  friendshipPreference: string;
  datingEnabled: boolean;
  friendshipEnabled: boolean;
  campusVerified: boolean;
  emailVerified: boolean;
  isDemo: boolean;
  isOnline: boolean | null;
  lastActiveAt: string | null;
  promptQuestion: string | null;
  promptAnswer: string | null;
  interests: Array<{ id: string; name: string; category: string; icon: string }>;
  photos: Array<{ id: string; url: string; caption: string | null; isPrimary: boolean }>;
  showCompatibility: boolean;
}

export async function getBlockedUserIds(userId: string): Promise<Set<string>> {
  const blocks = await prisma.block.findMany({
    where: {
      OR: [{ blockerId: userId }, { blockedId: userId }],
    },
    select: { blockerId: true, blockedId: true },
  });
  const set = new Set<string>();
  for (const b of blocks) {
    if (b.blockerId === userId) set.add(b.blockedId);
    if (b.blockedId === userId) set.add(b.blockerId);
  }
  return set;
}

export function toMatchableProfile(userRecord: {
  id: string;
  profile: {
    age: number;
    gender: string;
    university: string;
    department: string;
    yearOfStudy: string;
    city: string;
    latitude: number | null;
    longitude: number | null;
    hobbies: string;
    favouriteMusic: string;
    favouriteMovies: string;
    favouriteSports: string;
    personalityTraits: string;
    lifestyle: string;
    relationshipIntention: string;
    friendshipPreference: string;
  };
  userInterests: Array<{ interest: { name: string } }>;
}): MatchableProfile {
  const p = userRecord.profile;
  return {
    userId: userRecord.id,
    age: p.age,
    gender: p.gender,
    university: p.university,
    department: p.department,
    yearOfStudy: p.yearOfStudy,
    city: p.city,
    latitude: p.latitude,
    longitude: p.longitude,
    hobbies: p.hobbies,
    favouriteMusic: p.favouriteMusic,
    favouriteMovies: p.favouriteMovies,
    favouriteSports: p.favouriteSports,
    personalityTraits: p.personalityTraits,
    lifestyle: p.lifestyle,
    relationshipIntention: p.relationshipIntention,
    friendshipPreference: p.friendshipPreference,
    interests: userRecord.userInterests.map((ui) => ui.interest.name),
  };
}

export function toMatchPreferences(
  pref: {
    minAge: number;
    maxAge: number;
    maxDistanceKm: number;
    preferredGenders: string;
    sameUniversityOnly: boolean;
    personalityFocus: string;
  } | null
): MatchPreferences | null {
  if (!pref) return null;
  return {
    minAge: pref.minAge,
    maxAge: pref.maxAge,
    maxDistanceKm: pref.maxDistanceKm,
    preferredGenders: pref.preferredGenders,
    sameUniversityOnly: pref.sameUniversityOnly,
    personalityFocus: pref.personalityFocus,
  };
}

/**
 * Serializes a user profile for public viewing while strictly respecting
 * visibility preferences and never leaking emails, password hashes, or private fields.
 */
export function serializePublicProfile(
  userRecord: {
    id: string;
    campusVerified: boolean;
    emailVerified: boolean;
    isDemo: boolean;
    isOnline: boolean;
    lastActiveAt: Date;
    profile: {
      fullName: string;
      age: number;
      avatarUrl: string | null;
      gender: string;
      pronouns: string | null;
      university: string;
      course: string;
      department: string;
      yearOfStudy: string;
      location: string;
      city: string;
      bio: string;
      hobbies: string;
      favouriteMusic: string;
      favouriteMovies: string;
      favouriteSports: string;
      personalityTraits: string;
      lifestyle: string;
      relationshipIntention: string;
      friendshipPreference: string;
      datingEnabled: boolean;
      friendshipEnabled: boolean;
      visibilitySettings: string;
      promptQuestion: string | null;
      promptAnswer: string | null;
    };
    userInterests: Array<{ interest: { id: string; name: string; category: string; icon: string } }>;
    photos: Array<{ id: string; url: string; caption: string | null; isPrimary: boolean; moderationStatus: string }>;
  },
  isOwner = false
): PublicProfileDTO {
  const p = userRecord.profile;
  const vis = parseVisibility(p.visibilitySettings);
  const approvedPhotos = userRecord.photos.filter(
    (ph) => isOwner || ph.moderationStatus === "APPROVED"
  );
  const primaryPhoto = approvedPhotos.find((ph) => ph.isPrimary) ?? approvedPhotos[0];

  return {
    userId: userRecord.id,
    fullName: p.fullName,
    age: isOwner || vis.showAge ? p.age : null,
    avatarUrl: primaryPhoto?.url ?? p.avatarUrl,
    gender: p.gender,
    pronouns: p.pronouns,
    university: isOwner || vis.showUniversity ? p.university : null,
    course: isOwner || vis.showDepartment ? p.course : null,
    department: isOwner || vis.showDepartment ? p.department : null,
    yearOfStudy: isOwner || vis.showUniversity ? p.yearOfStudy : null,
    location: isOwner || vis.showLocation ? p.location : null,
    city: isOwner || vis.showLocation ? p.city : null,
    bio: p.bio,
    hobbies: parseStringArray(p.hobbies),
    favouriteMusic: isOwner || vis.showMusic ? parseStringArray(p.favouriteMusic) : [],
    favouriteMovies: isOwner || vis.showMovies ? parseStringArray(p.favouriteMovies) : [],
    favouriteSports: isOwner || vis.showSports ? parseStringArray(p.favouriteSports) : [],
    personalityTraits: parseStringArray(p.personalityTraits),
    lifestyle: safeJsonParse<Record<string, string>>(p.lifestyle, {}),
    relationshipIntention: p.relationshipIntention,
    friendshipPreference: p.friendshipPreference,
    datingEnabled: p.datingEnabled,
    friendshipEnabled: p.friendshipEnabled,
    campusVerified: userRecord.campusVerified,
    emailVerified: userRecord.emailVerified,
    isDemo: userRecord.isDemo,
    isOnline: isOwner || vis.showOnlineStatus ? userRecord.isOnline : null,
    lastActiveAt:
      isOwner || vis.showLastActive ? userRecord.lastActiveAt.toISOString() : null,
    promptQuestion: p.promptQuestion,
    promptAnswer: p.promptAnswer,
    interests: userRecord.userInterests.map((ui) => ui.interest),
    photos: approvedPhotos.map((ph) => ({
      id: ph.id,
      url: ph.url,
      caption: ph.caption,
      isPrimary: ph.isPrimary,
    })),
    showCompatibility: isOwner || vis.showCompatibility,
  };
}
