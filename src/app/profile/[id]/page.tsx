"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  Film,
  Flag,
  GraduationCap,
  Heart,
  MapPin,
  MessageCircle,
  Music,
  Sparkles,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { MatchCelebrationModal, type MatchModalData } from "@/components/MatchCelebrationModal";
import { SafetyActionModal } from "@/components/SafetyActionModal";
import { FRIENDSHIP_PREFERENCES, RELATIONSHIP_INTENTIONS } from "@/lib/constants";
import { formatRelativeTime, labelForEnum } from "@/lib/utils";
import type { PublicProfileDTO } from "@/lib/profile-helper";
import type { CompatibilityResult } from "@/lib/matching";

export default function DetailedProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") === "FRIENDSHIP" ? "FRIENDSHIP" : "DATING";
  const router = useRouter();
  const { user, pushToast } = useAuth();

  const [profile, setProfile] = useState<PublicProfileDTO | null>(null);
  const [compat, setCompat] = useState<CompatibilityResult | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [myAction, setMyAction] = useState<string | null>(null);
  const [matchInfo, setMatchInfo] = useState<{
    id: string;
    mode: string;
    conversationId: string | null;
  } | null>(null);
  const [activePhoto, setActivePhoto] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [matchModal, setMatchModal] = useState<MatchModalData | null>(null);
  const [safetyModal, setSafetyModal] = useState<"block" | "report" | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetch(`/api/profile/${id}?mode=${mode}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Profile unavailable");
        setProfile(data.profile);
        setCompat(data.compatibility);
        setIsOwner(data.isOwner);
        setMyAction(data.myAction);
        setMatchInfo(data.match);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load profile"))
      .finally(() => setLoading(false));
  }, [user, id, mode]);

  async function handleAction(action: "LIKE" | "SUPER_LIKE" | "PASS") {
    if (!profile) return;
    try {
      const res = await fetch("/api/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId: profile.userId, mode, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      setMyAction(action);
      if (data.matched && data.match) {
        setMatchInfo({
          id: data.match.id,
          mode,
          conversationId: data.match.conversationId,
        });
        setMatchModal({
          matchId: data.match.id,
          conversationId: data.match.conversationId,
          mode,
          compatibilityScore: data.match.compatibilityScore,
          explanations: data.match.explanations || [],
          partner: data.match.partner,
        });
      } else {
        pushToast({
          title: action === "PASS" ? "Passed" : "Sent!",
          body:
            action === "PASS"
              ? `You passed on ${profile.fullName}.`
              : `Your ${action === "SUPER_LIKE" ? "spark" : "like"} was sent to ${profile.fullName}.`,
          variant: "success",
        });
      }
    } catch (err) {
      pushToast({
        title: "Error",
        body: err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    }
  }

  return (
    <AppShell activeMode={mode}>
      <button
        onClick={() => router.back()}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-purple-200/80 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      {loading ? (
        <div className="flex h-80 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-pink-400/30 border-t-pink-400" />
        </div>
      ) : error || !profile ? (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <h2 className="font-display text-xl font-bold text-white">Profile unavailable</h2>
          <p className="mt-2 text-sm text-purple-100/70">{error || "Not found."}</p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Photo Gallery */}
          <div className="lg:col-span-5 space-y-3">
            <div className="relative overflow-hidden rounded-[2rem] border border-purple-200/15 bg-[#120822] aspect-[3/4]">
              <img
                src={
                  profile.photos[activePhoto]?.url ||
                  profile.avatarUrl ||
                  "/demo-avatars/maya.svg"
                }
                alt={profile.fullName}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#090512] via-[#090512]/50 to-transparent p-6">
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-3xl font-extrabold text-white">
                    {profile.fullName}
                    {profile.age ? `, ${profile.age}` : ""}
                  </h1>
                  {profile.campusVerified && (
                    <BadgeCheck className="h-6 w-6 text-emerald-400 shrink-0" />
                  )}
                </div>
                {profile.pronouns && (
                  <p className="text-xs text-purple-200/80">{profile.pronouns}</p>
                )}
                {profile.isOnline !== null && (
                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-purple-100/85">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        profile.isOnline ? "bg-emerald-400" : "bg-purple-300/40"
                      }`}
                    />
                    {profile.isOnline
                      ? "Online now"
                      : profile.lastActiveAt
                        ? `Active ${formatRelativeTime(profile.lastActiveAt)}`
                        : "Offline"}
                  </p>
                )}
              </div>
            </div>

            {profile.photos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {profile.photos.map((ph, idx) => (
                  <button
                    key={ph.id}
                    onClick={() => setActivePhoto(idx)}
                    className={`h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      idx === activePhoto ? "border-pink-400" : "border-transparent opacity-65"
                    }`}
                  >
                    <img src={ph.url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Action buttons */}
            <div className="glass-panel rounded-3xl p-4 space-y-3">
              {isOwner ? (
                <Link
                  href="/profile/edit"
                  className="btn-cupid block w-full rounded-full py-3 text-center text-sm font-bold"
                >
                  Edit My Profile
                </Link>
              ) : matchInfo?.conversationId ? (
                <Link
                  href={`/chat/${matchInfo.conversationId}`}
                  className="btn-cupid flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold"
                >
                  <MessageCircle className="h-4 w-4" /> Message {profile.fullName.split(" ")[0]}
                </Link>
              ) : (
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => handleAction("PASS")}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-rose-400/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25"
                    aria-label="Pass"
                  >
                    <X className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => handleAction("SUPER_LIKE")}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-500/15 py-3 text-xs font-bold text-violet-100 hover:bg-violet-500/25"
                  >
                    <Sparkles className="h-4 w-4" /> Super Spark
                  </button>
                  <button
                    onClick={() => handleAction("LIKE")}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-3 text-xs font-bold ${
                      mode === "FRIENDSHIP" ? "btn-friendship" : "btn-cupid"
                    }`}
                  >
                    {mode === "FRIENDSHIP" ? (
                      <>
                        <Users className="h-4 w-4" /> Connect
                      </>
                    ) : (
                      <>
                        <Heart className="h-4 w-4 fill-white" />{" "}
                        {myAction === "LIKE" ? "Liked" : "Like"}
                      </>
                    )}
                  </button>
                </div>
              )}

              {!isOwner && (
                <div className="flex items-center justify-center gap-6 pt-2 border-t border-white/10 text-xs">
                  <button
                    onClick={() => setSafetyModal("block")}
                    className="inline-flex items-center gap-1 text-purple-200/70 hover:text-rose-300"
                  >
                    <Ban className="h-3.5 w-3.5" /> Block
                  </button>
                  <button
                    onClick={() => setSafetyModal("report")}
                    className="inline-flex items-center gap-1 text-purple-200/70 hover:text-amber-300"
                  >
                    <Flag className="h-3.5 w-3.5" /> Report
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Detailed Info & Compatibility */}
          <div className="lg:col-span-7 space-y-5">
            {/* Compatibility Card */}
            {compat && (
              <div className="glass-panel rounded-3xl p-6 border border-pink-400/25">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-pink-300">
                      {mode === "FRIENDSHIP" ? "Friendship" : "Dating"} Compatibility Breakdown
                    </p>
                    <p className="mt-1 text-[11px] text-purple-200/65">{compat.disclaimer}</p>
                  </div>
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-violet-600 font-display text-2xl font-extrabold text-white shadow-lg">
                    {compat.score}%
                  </div>
                </div>

                {compat.explanations.length > 0 && (
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {compat.explanations.map((ex, i) => (
                      <div
                        key={i}
                        className="rounded-xl bg-white/[0.05] px-3.5 py-2 text-xs text-purple-100 border border-white/10"
                      >
                        ✦ {ex.label}
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-5 grid gap-2.5 sm:grid-cols-2 text-xs">
                  {[
                    { label: "Shared Interests", val: compat.breakdown.interests, max: mode === "DATING" ? 24 : 28 },
                    { label: "Personality Synergy", val: compat.breakdown.personality, max: mode === "DATING" ? 14 : 12 },
                    { label: "Intentions & Goals", val: compat.breakdown.intentions, max: mode === "DATING" ? 16 : 12 },
                    { label: "Lifestyle Rhythm", val: compat.breakdown.lifestyle, max: 12 },
                    { label: "Music, Film & Sports", val: compat.breakdown.taste, max: mode === "DATING" ? 10 : 8 },
                    { label: "Campus & Distance", val: compat.breakdown.campusDistance, max: mode === "DATING" ? 8 : 10 },
                  ].map((row) => (
                    <div key={row.label}>
                      <div className="flex justify-between text-purple-100/80 mb-1">
                        <span>{row.label}</span>
                        <span>{Math.min(100, Math.round((row.val / row.max) * 100))}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            mode === "FRIENDSHIP"
                              ? "bg-gradient-to-r from-violet-400 to-cyan-400"
                              : "bg-gradient-to-r from-pink-500 to-violet-400"
                          }`}
                          style={{ width: `${Math.min(100, Math.round((row.val / row.max) * 100))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bio & Prompt */}
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-purple-300">About</h2>
                <p className="mt-2 text-sm leading-relaxed text-purple-50/90">
                  {profile.bio || "No bio written yet."}
                </p>
              </div>
              {profile.promptQuestion && profile.promptAnswer && (
                <div className="rounded-2xl border border-pink-400/20 bg-pink-500/8 p-4">
                  <p className="text-xs font-semibold text-pink-200">{profile.promptQuestion}</p>
                  <p className="mt-1.5 font-display text-base font-semibold text-white">
                    &ldquo;{profile.promptAnswer}&rdquo;
                  </p>
                </div>
              )}
              <div className="grid gap-3 pt-2 sm:grid-cols-2 text-xs text-purple-100/85">
                {profile.university && (
                  <div className="flex items-start gap-2">
                    <GraduationCap className="h-4 w-4 text-pink-300 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-white">{profile.university}</p>
                      <p className="text-purple-200/70">
                        {[profile.course, profile.department, profile.yearOfStudy]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  </div>
                )}
                {(profile.location || profile.city) && (
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-violet-300 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-white">
                        {profile.city || profile.location}
                      </p>
                      <p className="text-purple-200/70">{profile.location}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Intentions & Traits */}
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap gap-2">
                {profile.datingEnabled && (
                  <span className="rounded-full bg-pink-500/15 border border-pink-400/30 px-3 py-1 text-xs font-semibold text-pink-200">
                    Dating: {labelForEnum(RELATIONSHIP_INTENTIONS, profile.relationshipIntention)}
                  </span>
                )}
                {profile.friendshipEnabled && (
                  <span className="rounded-full bg-cyan-500/15 border border-cyan-400/30 px-3 py-1 text-xs font-semibold text-cyan-200">
                    Friends: {labelForEnum(FRIENDSHIP_PREFERENCES, profile.friendshipPreference)}
                  </span>
                )}
              </div>

              {profile.interests.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-purple-300 mb-2">
                    Interests
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {profile.interests.map((i) => {
                      const mutual = compat?.mutualInterests.includes(i.name);
                      return (
                        <span
                          key={i.id}
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            mutual
                              ? "bg-pink-500/30 text-white border border-pink-400/45"
                              : "bg-white/8 text-purple-100"
                          }`}
                        >
                          {i.name}
                          {mutual ? " ★" : ""}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {profile.personalityTraits.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-purple-300 mb-2">
                    Personality
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {profile.personalityTraits.map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-violet-500/18 border border-violet-300/20 px-3 py-1 text-xs text-purple-100"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3 pt-2 border-t border-white/10 text-xs">
                {profile.favouriteMusic.length > 0 && (
                  <div>
                    <p className="flex items-center gap-1.5 font-bold text-pink-200 mb-1.5">
                      <Music className="h-3.5 w-3.5" /> Music
                    </p>
                    <p className="text-purple-100/80">{profile.favouriteMusic.join(", ")}</p>
                  </div>
                )}
                {profile.favouriteMovies.length > 0 && (
                  <div>
                    <p className="flex items-center gap-1.5 font-bold text-purple-200 mb-1.5">
                      <Film className="h-3.5 w-3.5" /> Movies
                    </p>
                    <p className="text-purple-100/80">{profile.favouriteMovies.join(", ")}</p>
                  </div>
                )}
                {profile.favouriteSports.length > 0 && (
                  <div>
                    <p className="flex items-center gap-1.5 font-bold text-cyan-200 mb-1.5">
                      <Trophy className="h-3.5 w-3.5" /> Sports
                    </p>
                    <p className="text-purple-100/80">{profile.favouriteSports.join(", ")}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <MatchCelebrationModal
        match={matchModal}
        myAvatar={user?.profile.avatarUrl || null}
        myName={user?.profile.fullName || ""}
        onClose={() => setMatchModal(null)}
      />

      {profile && (
        <SafetyActionModal
          open={safetyModal !== null}
          mode={safetyModal ?? "report"}
          targetUserId={profile.userId}
          targetName={profile.fullName}
          onClose={() => setSafetyModal(null)}
          onSuccess={() => {
            if (safetyModal === "block") router.push("/discover");
          }}
        />
      )}
    </AppShell>
  );
}
