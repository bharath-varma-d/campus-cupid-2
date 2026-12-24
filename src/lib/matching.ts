import { haversineDistanceKm, parseStringArray, safeJsonParse } from "./utils";

export interface MatchableProfile {
  userId: string;
  age: number;
  gender: string;
  university: string;
  department: string;
  yearOfStudy: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  hobbies: string | string[];
  favouriteMusic: string | string[];
  favouriteMovies: string | string[];
  favouriteSports: string | string[];
  personalityTraits: string | string[];
  lifestyle: string | Record<string, string>;
  relationshipIntention: string;
  friendshipPreference: string;
  interests: string[]; // interest names
}

export interface MatchPreferences {
  minAge: number;
  maxAge: number;
  maxDistanceKm: number;
  preferredGenders: string | string[];
  sameUniversityOnly: boolean;
  personalityFocus: string; // SIMILAR | COMPLEMENTARY | BALANCED
}

export interface CompatibilityResult {
  score: number;
  distanceKm: number | null;
  mutualInterests: string[];
  mutualHobbies: string[];
  mutualMusic: string[];
  mutualMovies: string[];
  mutualSports: string[];
  explanations: Array<{
    category: string;
    label: string;
    percentage?: number;
  }>;
  breakdown: {
    interests: number;
    hobbies: number;
    personality: number;
    intentions: number;
    lifestyle: number;
    taste: number;
    campusDistance: number;
    mutualPreferences: number;
  };
  disclaimer: string;
}

const COMPLEMENTARY_PAIRS: Array<[string, string]> = [
  ["Introvert", "Extrovert"],
  ["Planner", "Spontaneous"],
  ["Homebody", "Adventurous"],
  ["Early Bird", "Night Owl"],
  ["Calm & Grounded", "Playful"],
];

function normalizeList(input: string | string[]): string[] {
  const arr = Array.isArray(input) ? input : parseStringArray(input);
  return Array.from(new Set(arr.map((s) => s.trim()).filter(Boolean)));
}

function normalizeMap(input: string | Record<string, string>): Record<string, string> {
  if (typeof input === "object" && input !== null) return input;
  return safeJsonParse<Record<string, string>>(input, {});
}

function findOverlap(a: string[], b: string[]): string[] {
  const setB = new Set(b.map((item) => item.toLowerCase()));
  return a.filter((item) => setB.has(item.toLowerCase()));
}

function overlapRatio(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const mutual = findOverlap(a, b).length;
  const denom = Math.min(a.length, b.length);
  const jaccard = mutual / new Set([...a, ...b].map((s) => s.toLowerCase())).size;
  return Math.min(1, 0.55 * (mutual / denom) + 0.45 * jaccard);
}

export function computeCompatibility(
  me: MatchableProfile,
  other: MatchableProfile,
  myPrefs: MatchPreferences | null,
  otherPrefs: MatchPreferences | null,
  mode: "DATING" | "FRIENDSHIP" = "DATING"
): CompatibilityResult {
  const myInterests = Array.from(new Set(me.interests.filter(Boolean)));
  const theirInterests = Array.from(new Set(other.interests.filter(Boolean)));
  const mutualInterests = findOverlap(myInterests, theirInterests);
  const interestRatio = overlapRatio(myInterests, theirInterests);

  const myHobbies = normalizeList(me.hobbies);
  const theirHobbies = normalizeList(other.hobbies);
  const mutualHobbies = findOverlap(myHobbies, theirHobbies);
  const hobbyRatio = overlapRatio(myHobbies, theirHobbies);

  const myMusic = normalizeList(me.favouriteMusic);
  const theirMusic = normalizeList(other.favouriteMusic);
  const mutualMusic = findOverlap(myMusic, theirMusic);

  const myMovies = normalizeList(me.favouriteMovies);
  const theirMovies = normalizeList(other.favouriteMovies);
  const mutualMovies = findOverlap(myMovies, theirMovies);

  const mySports = normalizeList(me.favouriteSports);
  const theirSports = normalizeList(other.favouriteSports);
  const mutualSports = findOverlap(mySports, theirSports);

  const myTraits = normalizeList(me.personalityTraits);
  const theirTraits = normalizeList(other.personalityTraits);
  const sharedTraits = findOverlap(myTraits, theirTraits);

  let complementaryHits = 0;
  for (const [x, y] of COMPLEMENTARY_PAIRS) {
    if (
      (myTraits.includes(x) && theirTraits.includes(y)) ||
      (myTraits.includes(y) && theirTraits.includes(x))
    ) {
      complementaryHits += 1;
    }
  }

  const focus = myPrefs?.personalityFocus ?? "BALANCED";
  let personalityRatio = 0.35;
  if (myTraits.length > 0 && theirTraits.length > 0) {
    const sim = sharedTraits.length / Math.max(1, Math.min(myTraits.length, theirTraits.length));
    const comp = Math.min(1, complementaryHits / 2);
    if (focus === "SIMILAR") personalityRatio = 0.85 * sim + 0.15 * comp;
    else if (focus === "COMPLEMENTARY") personalityRatio = 0.3 * sim + 0.7 * comp;
    else personalityRatio = 0.6 * sim + 0.4 * comp;
  }

  // Lifestyle alignment
  const myLife = normalizeMap(me.lifestyle);
  const theirLife = normalizeMap(other.lifestyle);
  const lifeKeys = Object.keys(myLife).filter((k) => myLife[k] && theirLife[k]);
  let lifeMatches = 0;
  const matchedLifeLabels: string[] = [];
  for (const k of lifeKeys) {
    if (myLife[k].toLowerCase() === theirLife[k].toLowerCase()) {
      lifeMatches += 1;
      matchedLifeLabels.push(myLife[k]);
    }
  }
  const lifestyleRatio = lifeKeys.length > 0 ? lifeMatches / lifeKeys.length : 0.4;

  // Intentions / Friendship alignment
  let intentionScore = 0.5;
  if (mode === "DATING") {
    if (me.relationshipIntention === other.relationshipIntention) intentionScore = 1;
    else if (
      me.relationshipIntention === "OPEN_TO_BOTH" ||
      other.relationshipIntention === "OPEN_TO_BOTH" ||
      me.relationshipIntention === "FIGURING_IT_OUT" ||
      other.relationshipIntention === "FIGURING_IT_OUT"
    ) {
      intentionScore = 0.75;
    } else if (
      (me.relationshipIntention === "SERIOUS_RELATIONSHIP" &&
        other.relationshipIntention === "LONG_TERM_OPEN") ||
      (me.relationshipIntention === "LONG_TERM_OPEN" &&
        other.relationshipIntention === "SERIOUS_RELATIONSHIP")
    ) {
      intentionScore = 0.85;
    } else if (
      me.relationshipIntention === "FRIENDSHIP_ONLY" ||
      other.relationshipIntention === "FRIENDSHIP_ONLY"
    ) {
      intentionScore = 0.25;
    } else {
      intentionScore = 0.4;
    }
  } else {
    if (me.friendshipPreference === other.friendshipPreference) intentionScore = 1;
    else if (
      me.friendshipPreference === "STUDY_AND_SOCIAL" ||
      other.friendshipPreference === "STUDY_AND_SOCIAL"
    ) {
      intentionScore = 0.85;
    } else {
      intentionScore = 0.6;
    }
  }

  // Taste overlap (music, movies, sports)
  const musicR = overlapRatio(myMusic, theirMusic);
  const movieR = overlapRatio(myMovies, theirMovies);
  const sportR = overlapRatio(mySports, theirSports);
  const tasteRatio = (musicR * 0.45 + movieR * 0.3 + sportR * 0.25) || 0.2;

  // Campus & Distance
  const sameUniversity =
    me.university.trim().toLowerCase() === other.university.trim().toLowerCase();
  const sameDepartment =
    me.department.trim().toLowerCase() === other.department.trim().toLowerCase();
  const distanceKm = haversineDistanceKm(me.latitude, me.longitude, other.latitude, other.longitude);

  let campusDistRatio = 0.4;
  if (sameUniversity && sameDepartment) campusDistRatio = 1;
  else if (sameUniversity) campusDistRatio = 0.85;
  else if (me.city && other.city && me.city.toLowerCase() === other.city.toLowerCase()) {
    campusDistRatio = 0.7;
  }
  if (distanceKm !== null) {
    const maxD = myPrefs?.maxDistanceKm ?? 50;
    if (distanceKm <= 5) campusDistRatio = Math.max(campusDistRatio, 0.95);
    else if (distanceKm <= maxD) campusDistRatio = Math.max(campusDistRatio, 0.65);
    else campusDistRatio = Math.min(campusDistRatio, 0.25);
  }

  // Mutual preferences (age + gender)
  let mutualPrefRatio = 0.7;
  let prefChecks = 0;
  let prefPasses = 0;
  if (myPrefs) {
    prefChecks += 1;
    if (other.age >= myPrefs.minAge && other.age <= myPrefs.maxAge) prefPasses += 1;
    const g = normalizeList(myPrefs.preferredGenders);
    if (mode === "FRIENDSHIP" || g.includes("ALL") || g.includes(other.gender)) {
      prefChecks += 1;
      prefPasses += 1;
    } else {
      prefChecks += 1;
    }
  }
  if (otherPrefs) {
    prefChecks += 1;
    if (me.age >= otherPrefs.minAge && me.age <= otherPrefs.maxAge) prefPasses += 1;
    const g = normalizeList(otherPrefs.preferredGenders);
    if (mode === "FRIENDSHIP" || g.includes("ALL") || g.includes(me.gender)) {
      prefChecks += 1;
      prefPasses += 1;
    } else {
      prefChecks += 1;
    }
  }
  if (prefChecks > 0) mutualPrefRatio = prefPasses / prefChecks;

  // Weighted breakdown summing to 100
  const weights =
    mode === "DATING"
      ? {
          interests: 24,
          hobbies: 10,
          personality: 14,
          intentions: 16,
          lifestyle: 12,
          taste: 10,
          campusDistance: 8,
          mutualPreferences: 6,
        }
      : {
          interests: 28,
          hobbies: 14,
          personality: 12,
          intentions: 12,
          lifestyle: 12,
          taste: 8,
          campusDistance: 10,
          mutualPreferences: 4,
        };

  const breakdown = {
    interests: Math.round(interestRatio * weights.interests),
    hobbies: Math.round(hobbyRatio * weights.hobbies),
    personality: Math.round(personalityRatio * weights.personality),
    intentions: Math.round(intentionScore * weights.intentions),
    lifestyle: Math.round(lifestyleRatio * weights.lifestyle),
    taste: Math.round(tasteRatio * weights.taste),
    campusDistance: Math.round(campusDistRatio * weights.campusDistance),
    mutualPreferences: Math.round(mutualPrefRatio * weights.mutualPreferences),
  };

  const rawTotal =
    breakdown.interests +
    breakdown.hobbies +
    breakdown.personality +
    breakdown.intentions +
    breakdown.lifestyle +
    breakdown.taste +
    breakdown.campusDistance +
    breakdown.mutualPreferences;

  // Calibrate into believable 38..97 range (never claim 100% scientifically guaranteed)
  const score = Math.max(38, Math.min(97, Math.round(rawTotal * 0.72 + 27)));

  const explanations: CompatibilityResult["explanations"] = [];
  if (mutualInterests.length > 0) {
    const pct = Math.min(96, Math.max(35, Math.round(interestRatio * 100)));
    explanations.push({
      category: "interests",
      label: `${pct}% shared interests (${mutualInterests.slice(0, 3).join(", ")})`,
      percentage: pct,
    });
  }
  if (mutualHobbies.length > 0) {
    explanations.push({
      category: "hobbies",
      label: `Both enjoy ${mutualHobbies.slice(0, 2).join(" & ").toLowerCase()}`,
    });
  }
  if (mutualMusic.length > 0) {
    explanations.push({
      category: "music",
      label: `Similar music taste (${mutualMusic.slice(0, 2).join(", ")})`,
    });
  }
  if (sameUniversity && sameDepartment) {
    explanations.push({
      category: "academics",
      label: `Shared academic path in ${me.department}`,
    });
  } else if (sameUniversity) {
    explanations.push({
      category: "campus",
      label: `Both studying at ${me.university}`,
    });
  }
  if (matchedLifeLabels.length > 0) {
    explanations.push({
      category: "lifestyle",
      label: `Compatible lifestyle: ${matchedLifeLabels.slice(0, 2).join(" · ")}`,
    });
  }
  if (sharedTraits.length > 0) {
    explanations.push({
      category: "personality",
      label: `Both describe themselves as ${sharedTraits.slice(0, 2).join(" & ")}`,
    });
  } else if (complementaryHits > 0) {
    explanations.push({
      category: "personality",
      label: "Complementary personality energies",
    });
  }
  if (mode === "DATING" && intentionScore >= 0.85) {
    explanations.push({
      category: "intentions",
      label: "Aligned relationship intentions",
    });
  }
  if (mode === "FRIENDSHIP" && intentionScore >= 0.85) {
    explanations.push({
      category: "friendship",
      label: "Matching friendship & hangout goals",
    });
  }
  if (mutualMovies.length > 0) {
    explanations.push({
      category: "movies",
      label: `Movie overlap: ${mutualMovies.slice(0, 2).join(", ")}`,
    });
  }
  if (mutualSports.length > 0) {
    explanations.push({
      category: "sports",
      label: `Shared sports interest: ${mutualSports.slice(0, 2).join(", ")}`,
    });
  }

  return {
    score,
    distanceKm,
    mutualInterests,
    mutualHobbies,
    mutualMusic,
    mutualMovies,
    mutualSports,
    explanations: explanations.slice(0, 6),
    breakdown,
    disclaimer:
      "Compatibility scores reflect profile overlap and stated preferences—not scientifically proven predictions.",
  };
}

/**
 * Optionally delegates scoring to the Python FastAPI matching service
 * when MATCHING_SERVICE_URL is configured; safely falls back to the built-in TS engine.
 */
export async function computeCompatibilitySmart(
  me: MatchableProfile,
  other: MatchableProfile,
  myPrefs: MatchPreferences | null,
  otherPrefs: MatchPreferences | null,
  mode: "DATING" | "FRIENDSHIP" = "DATING"
): Promise<CompatibilityResult> {
  const serviceUrl = process.env.MATCHING_SERVICE_URL;
  if (serviceUrl) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1200);
      const res = await fetch(`${serviceUrl.replace(/\/$/, "")}/api/score`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.MATCHING_SERVICE_API_KEY
            ? { "X-Service-Key": process.env.MATCHING_SERVICE_API_KEY }
            : {}),
        },
        body: JSON.stringify({ me, other, myPrefs, otherPrefs, mode }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        return (await res.json()) as CompatibilityResult;
      }
    } catch {
      // Graceful fallback to local TypeScript scoring engine
    }
  }
  return computeCompatibility(me, other, myPrefs, otherPrefs, mode);
}
