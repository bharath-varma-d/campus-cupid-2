"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useMotionValue, useTransform } from "framer-motion";
import {
  BadgeCheck,
  Flag,
  GraduationCap,
  Heart,
  LayoutGrid,
  Layers,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "./AppShell";
import { useAuth } from "./AuthProvider";
import { MatchCelebrationModal, type MatchModalData } from "./MatchCelebrationModal";
import { SafetyActionModal } from "./SafetyActionModal";
import { FRIENDSHIP_PREFERENCES, RELATIONSHIP_INTENTIONS } from "@/lib/constants";
import { labelForEnum } from "@/lib/utils";
import type { PublicProfileDTO } from "@/lib/profile-helper";
import type { CompatibilityResult } from "@/lib/matching";

interface DiscoverItem {
  profile: PublicProfileDTO;
  compatibility: CompatibilityResult;
}

interface DiscoverClientProps {
  initialMode: "DATING" | "FRIENDSHIP";
}

function SwipeCard({
  item,
  mode,
  onAction,
  onSafety,
}: {
  item: DiscoverItem;
  mode: "DATING" | "FRIENDSHIP";
  onAction: (action: "LIKE" | "SUPER_LIKE" | "PASS") => void;
  onSafety: (type: "block" | "report") => void;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-14, 14]);
  const likeOpacity = useTransform(x, [35, 130], [0, 1]);
  const passOpacity = useTransform(x, [-130, -35], [1, 0]);
  const [photoIdx, setPhotoIdx] = useState(0);

  const photos =
    item.profile.photos.length > 0
      ? item.profile.photos.map((p) => p.url)
      : [item.profile.avatarUrl || "/demo-avatars/maya.svg"];

  return (
    <motion.div
      style={{ x, rotate }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      onDragEnd={(_, info) => {
        if (info.offset.x > 120) onAction("LIKE");
        else if (info.offset.x < -120) onAction("PASS");
      }}
      initial={{ scale: 0.95, opacity: 0, y: 18 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: -20 }}
      transition={{ type: "spring", damping: 24, stiffness: 260 }}
      className="relative mx-auto w-full max-w-[420px] cursor-grab active:cursor-grabbing select-none"
    >
      <div
        className={`relative overflow-hidden rounded-[2rem] border shadow-[0_30px_90px_rgba(4,2,10,0.65)] bg-[#130a24] ${
          mode === "FRIENDSHIP" ? "border-cyan-400/30" : "border-pink-400/30"
        }`}
      >
        {/* Drag stamps */}
        <motion.div
          style={{ opacity: likeOpacity }}
          className="pointer-events-none absolute top-14 left-5 z-20 -rotate-12 rounded-xl border-4 border-emerald-400 bg-black/45 px-4 py-1 text-xl font-extrabold tracking-widest text-emerald-300 backdrop-blur-sm"
        >
          {mode === "FRIENDSHIP" ? "CONNECT" : "LIKE"}
        </motion.div>
        <motion.div
          style={{ opacity: passOpacity }}
          className="pointer-events-none absolute top-14 right-5 z-20 rotate-12 rounded-xl border-4 border-rose-400 bg-black/45 px-4 py-1 text-xl font-extrabold tracking-widest text-rose-300 backdrop-blur-sm"
        >
          PASS
        </motion.div>

        {/* Photo gallery */}
        <div className="relative h-[400px] sm:h-[420px] xl:h-[460px] w-full overflow-hidden">
          <img
            src={photos[photoIdx]}
            alt={item.profile.fullName}
            draggable={false}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0516] via-[#0b0516]/25 to-transparent" />

          {/* Photo stepper bars */}
          {photos.length > 1 && (
            <div className="absolute top-3 left-4 right-4 z-10 flex gap-1.5">
              {photos.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPhotoIdx(idx)}
                  className={`h-1 flex-1 rounded-full transition ${
                    idx === photoIdx ? "bg-white" : "bg-white/30"
                  }`}
                  aria-label={`View photo ${idx + 1}`}
                />
              ))}
            </div>
          )}

          {/* Top badges */}
          <div className="absolute top-6 left-4 right-4 flex items-center justify-between">
            {item.profile.showCompatibility && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold backdrop-blur-md border ${
                  mode === "FRIENDSHIP"
                    ? "bg-cyan-500/20 text-cyan-100 border-cyan-300/35"
                    : "bg-pink-500/20 text-pink-100 border-pink-300/35"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {item.compatibility.score}% match
              </span>
            )}
            <div className="flex items-center gap-1.5">
              {item.profile.campusVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 border border-emerald-400/30 backdrop-blur-md">
                  <BadgeCheck className="h-3.5 w-3.5" /> Verified
                </span>
              )}
              <button
                type="button"
                onClick={() => onSafety("report")}
                className="rounded-full bg-black/45 p-1.5 text-purple-100/80 hover:text-amber-300 backdrop-blur-md"
                aria-label="Report profile"
              >
                <Flag className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Bottom identity overlay */}
          <div className="absolute bottom-4 left-5 right-5">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-3xl font-extrabold text-white">
                {item.profile.fullName}
                {item.profile.age ? (
                  <span className="ml-2 font-normal text-purple-200">{item.profile.age}</span>
                ) : null}
              </h2>
              {item.profile.isOnline && (
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0b0516]" />
              )}
            </div>

            {item.profile.university && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-purple-100/85">
                <GraduationCap className="h-3.5 w-3.5 text-pink-300 shrink-0" />
                <span className="truncate">
                  {item.profile.course ? `${item.profile.course} · ` : ""}
                  {item.profile.university}
                </span>
              </p>
            )}
            {(item.profile.city || item.compatibility.distanceKm !== null) && (
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-purple-200/75">
                <MapPin className="h-3.5 w-3.5 text-purple-300 shrink-0" />
                {item.profile.city || item.profile.location}
                {item.compatibility.distanceKm !== null
                  ? ` · ${item.compatibility.distanceKm} km away`
                  : ""}
              </p>
            )}

            <p className="mt-2.5 text-xs leading-relaxed text-purple-50/90 line-clamp-2">
              {item.profile.bio}
            </p>

            {/* Compatibility highlight */}
            {item.compatibility.explanations.length > 0 && (
              <div className="mt-3 rounded-xl bg-black/50 px-3 py-2 border border-white/10 backdrop-blur-md">
                <p className="text-[11px] font-semibold text-pink-200">
                  ✦ {item.compatibility.explanations[0].label}
                </p>
              </div>
            )}

            {/* Mutual interest chips */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {item.profile.interests.slice(0, 4).map((interest) => {
                const isMutual = item.compatibility.mutualInterests.includes(interest.name);
                return (
                  <span
                    key={interest.id}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-md ${
                      isMutual
                        ? "bg-pink-500/35 text-white border border-pink-300/45"
                        : "bg-white/12 text-purple-100"
                    }`}
                  >
                    {interest.name}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#0f081e]/95 border-t border-white/10">
          <Link
            href={`/profile/${item.profile.userId}?mode=${mode}`}
            className="text-xs font-semibold text-purple-200/80 hover:text-white underline-offset-4 hover:underline"
          >
            Full profile
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onAction("PASS")}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-rose-400/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25 hover:scale-105 transition"
              aria-label="Pass"
            >
              <X className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => onAction("SUPER_LIKE")}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-violet-400/40 bg-violet-500/20 text-violet-200 hover:bg-violet-500/35 hover:scale-105 transition"
              aria-label="Super Spark"
              title="Super Spark"
            >
              <Sparkles className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => onAction("LIKE")}
              className={`flex h-14 w-14 items-center justify-center rounded-full text-white shadow-xl hover:scale-105 transition ${
                mode === "FRIENDSHIP"
                  ? "bg-gradient-to-br from-violet-500 to-cyan-400 shadow-cyan-500/30"
                  : "bg-gradient-to-br from-pink-500 to-purple-600 shadow-pink-500/40"
              }`}
              aria-label="Like"
            >
              {mode === "FRIENDSHIP" ? (
                <Users className="h-6 w-6" />
              ) : (
                <Heart className="h-6 w-6 fill-white" />
              )}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function DiscoverClient({ initialMode }: DiscoverClientProps) {
  const { user, pushToast } = useAuth();
  const [mode, setMode] = useState<"DATING" | "FRIENDSHIP">(initialMode);
  const [view, setView] = useState<"stack" | "grid">("stack");
  const [items, setItems] = useState<DiscoverItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [matchModal, setMatchModal] = useState<MatchModalData | null>(null);
  const [safetyModal, setSafetyModal] = useState<{
    open: boolean;
    mode: "block" | "report";
    userId: string;
    name: string;
  }>({ open: false, mode: "report", userId: "", name: "" });

  const [filters, setFilters] = useState({
    q: "",
    minAge: "18",
    maxAge: "30",
    university: "",
    department: "",
    location: "",
    interest: "",
    intention: "ALL",
    friendshipGoal: "ALL",
    includeSeen: false,
  });
  const [filterMeta, setFilterMeta] = useState<{ universities: string[]; departments: string[] }>({
    universities: [],
    departments: [],
  });

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        mode,
        ...(filters.q ? { q: filters.q } : {}),
        minAge: filters.minAge,
        maxAge: filters.maxAge,
        ...(filters.university ? { university: filters.university } : {}),
        ...(filters.department ? { department: filters.department } : {}),
        ...(filters.location ? { location: filters.location } : {}),
        ...(filters.interest ? { interest: filters.interest } : {}),
        ...(mode === "DATING" && filters.intention !== "ALL" ? { intention: filters.intention } : {}),
        ...(mode === "FRIENDSHIP" && filters.friendshipGoal !== "ALL"
          ? { friendshipGoal: filters.friendshipGoal }
          : {}),
        ...(filters.includeSeen ? { includeSeen: "true" } : {}),
      });
      const res = await fetch(`/api/discover?${qs.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.profiles || []);
        setFilterMeta(data.filters || { universities: [], departments: [] });
      }
    } finally {
      setLoading(false);
    }
  }, [mode, filters]);

  useEffect(() => {
    if (user) loadProfiles();
  }, [user, loadProfiles]);

  async function handleAction(targetUserId: string, action: "LIKE" | "SUPER_LIKE" | "PASS") {
    const prevItems = items;
    setItems((curr) => curr.filter((x) => x.profile.userId !== targetUserId));
    try {
      const res = await fetch("/api/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId, mode, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");

      if (data.matched && data.match) {
        setMatchModal({
          matchId: data.match.id,
          conversationId: data.match.conversationId,
          mode,
          compatibilityScore: data.match.compatibilityScore,
          explanations: data.match.explanations || [],
          partner: data.match.partner,
        });
      } else if (action === "SUPER_LIKE") {
        pushToast({
          title: mode === "FRIENDSHIP" ? "Friendship Spark sent!" : "Super Spark sent!",
          body: "They'll see your standout invite right away.",
          variant: "success",
        });
      }
    } catch (err) {
      setItems(prevItems);
      pushToast({
        title: "Action failed",
        body: err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    }
  }

  const currentTop = items[0];

  return (
    <AppShell activeMode={mode}>
      {/* Header & Controls */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              {mode === "FRIENDSHIP" ? (
                <span className="friendship-gradient-text">Friendship Mode</span>
              ) : (
                <span className="cupid-gradient-text">Dating Mode</span>
              )}
            </h1>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-purple-200">
              {items.length} nearby
            </span>
          </div>
          <p className="mt-1 text-xs text-purple-200/70">
            {mode === "FRIENDSHIP"
              ? "Find study buddies, club crews, and genuine campus friends."
              : "Compatibility scores reflect shared profile overlap—not scientifically proven predictions."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-white/5 p-1 border border-white/10">
            <button
              onClick={() => setMode("DATING")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                mode === "DATING"
                  ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white"
                  : "text-purple-200/70 hover:text-white"
              }`}
            >
              Dating
            </button>
            <button
              onClick={() => setMode("FRIENDSHIP")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                mode === "FRIENDSHIP"
                  ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-white"
                  : "text-purple-200/70 hover:text-white"
              }`}
            >
              Friendship
            </button>
          </div>

          <button
            onClick={() => setView(view === "stack" ? "grid" : "stack")}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-purple-100 hover:bg-white/10"
          >
            {view === "stack" ? (
              <>
                <LayoutGrid className="h-3.5 w-3.5" /> Grid
              </>
            ) : (
              <>
                <Layers className="h-3.5 w-3.5" /> Swipe
              </>
            )}
          </button>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
              showFilters
                ? "border-pink-400/50 bg-pink-500/20 text-pink-100"
                : "border-white/15 bg-white/5 text-purple-100 hover:bg-white/10"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>
        </div>
      </div>

      {/* Filter Drawer */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6 overflow-hidden"
          >
            <div className="glass-panel rounded-3xl p-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative sm:col-span-2">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-purple-300/60" />
                <input
                  value={filters.q}
                  onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                  placeholder="Search name, major, interest, campus…"
                  className="input-cupid pl-10"
                />
              </div>

              <div>
                <input
                  value={filters.interest}
                  onChange={(e) => setFilters({ ...filters, interest: e.target.value })}
                  placeholder="Interest (e.g. Hiking, Coffee)"
                  className="input-cupid"
                />
              </div>

              <div>
                <input
                  value={filters.location}
                  onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                  placeholder="City or area"
                  className="input-cupid"
                />
              </div>

              <select
                value={filters.university}
                onChange={(e) => setFilters({ ...filters, university: e.target.value })}
                className="input-cupid"
              >
                <option value="" className="bg-[#120822]">
                  All universities
                </option>
                {filterMeta.universities.map((u) => (
                  <option key={u} value={u} className="bg-[#120822]">
                    {u}
                  </option>
                ))}
              </select>

              <select
                value={filters.department}
                onChange={(e) => setFilters({ ...filters, department: e.target.value })}
                className="input-cupid"
              >
                <option value="" className="bg-[#120822]">
                  All departments
                </option>
                {filterMeta.departments.map((d) => (
                  <option key={d} value={d} className="bg-[#120822]">
                    {d}
                  </option>
                ))}
              </select>

              {mode === "DATING" ? (
                <select
                  value={filters.intention}
                  onChange={(e) => setFilters({ ...filters, intention: e.target.value })}
                  className="input-cupid"
                >
                  <option value="ALL" className="bg-[#120822]">
                    Any intention
                  </option>
                  {RELATIONSHIP_INTENTIONS.map((i) => (
                    <option key={i.value} value={i.value} className="bg-[#120822]">
                      {i.label}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={filters.friendshipGoal}
                  onChange={(e) => setFilters({ ...filters, friendshipGoal: e.target.value })}
                  className="input-cupid"
                >
                  <option value="ALL" className="bg-[#120822]">
                    Any friendship goal
                  </option>
                  {FRIENDSHIP_PREFERENCES.map((i) => (
                    <option key={i.value} value={i.value} className="bg-[#120822]">
                      {i.label}
                    </option>
                  ))}
                </select>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={18}
                  max={80}
                  value={filters.minAge}
                  onChange={(e) => setFilters({ ...filters, minAge: e.target.value })}
                  className="input-cupid text-center"
                  aria-label="Minimum age"
                />
                <span className="text-xs text-purple-200/60">to</span>
                <input
                  type="number"
                  min={18}
                  max={99}
                  value={filters.maxAge}
                  onChange={(e) => setFilters({ ...filters, maxAge: e.target.value })}
                  className="input-cupid text-center"
                  aria-label="Maximum age"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-purple-100/80 sm:col-span-2 lg:col-span-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.includeSeen}
                  onChange={(e) => setFilters({ ...filters, includeSeen: e.target.checked })}
                  className="h-4 w-4 accent-pink-500"
                />
                Include profiles I&apos;ve already passed or liked
              </label>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      {loading ? (
        <div className="flex h-[460px] items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-pink-500/30 border-t-pink-400" />
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel mx-auto max-w-md rounded-3xl p-10 text-center">
          <Sparkles className="mx-auto h-12 w-12 text-pink-300/80" />
          <h3 className="mt-4 font-display text-xl font-bold text-white">You&apos;re all caught up!</h3>
          <p className="mt-2 text-sm text-purple-100/70">
            No more unseen profiles match your current filters in{" "}
            {mode === "FRIENDSHIP" ? "Friendship Mode" : "Dating Mode"}.
          </p>
          <button
            onClick={() => {
              setFilters((f) => ({ ...f, q: "", university: "", department: "", interest: "", location: "", intention: "ALL", friendshipGoal: "ALL", includeSeen: true }));
            }}
            className="btn-cupid mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
          >
            <RefreshCw className="h-4 w-4" /> Browse Everyone Again
          </button>
        </div>
      ) : view === "stack" ? (
        <div className="py-2">
          <AnimatePresence mode="wait">
            {currentTop && (
              <SwipeCard
                key={`${mode}-${currentTop.profile.userId}`}
                item={currentTop}
                mode={mode}
                onAction={(action) => handleAction(currentTop.profile.userId, action)}
                onSafety={(safetyType) =>
                  setSafetyModal({
                    open: true,
                    mode: safetyType,
                    userId: currentTop.profile.userId,
                    name: currentTop.profile.fullName,
                  })
                }
              />
            )}
          </AnimatePresence>
          <p className="mt-4 text-center text-[11px] text-purple-200/50">
            Tip: Drag the card left to pass or right to like, or use the action buttons.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.profile.userId}
              className="glass-panel glass-panel-hover overflow-hidden rounded-3xl flex flex-col"
            >
              <Link
                href={`/profile/${item.profile.userId}?mode=${mode}`}
                className="relative h-64 w-full block overflow-hidden"
              >
                <img
                  src={item.profile.avatarUrl || "/demo-avatars/maya.svg"}
                  alt={item.profile.fullName}
                  className="h-full w-full object-cover transition duration-300 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d061b] via-transparent to-transparent" />
                {item.profile.showCompatibility && (
                  <span
                    className={`absolute top-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur-md ${
                      mode === "FRIENDSHIP"
                        ? "bg-cyan-500/25 text-cyan-100 border border-cyan-400/30"
                        : "bg-pink-500/25 text-pink-100 border border-pink-400/30"
                    }`}
                  >
                    {item.compatibility.score}% match
                  </span>
                )}
                <div className="absolute bottom-3 left-4 right-4">
                  <h3 className="font-display text-lg font-bold text-white flex items-center gap-1.5">
                    {item.profile.fullName}
                    {item.profile.age ? `, ${item.profile.age}` : ""}
                    {item.profile.campusVerified && (
                      <BadgeCheck className="h-4 w-4 text-emerald-400" />
                    )}
                  </h3>
                  <p className="text-[11px] text-purple-100/80 truncate">
                    {item.profile.university}
                  </p>
                </div>
              </Link>
              <div className="p-4 flex-1 flex flex-col gap-3">
                <p className="text-xs text-purple-100/75 line-clamp-2">{item.profile.bio}</p>
                {item.compatibility.explanations[0] && (
                  <p className="text-[11px] font-semibold text-pink-200">
                    ✦ {item.compatibility.explanations[0].label}
                  </p>
                )}
                <p className="text-[11px] text-purple-200/60">
                  {mode === "FRIENDSHIP"
                    ? labelForEnum(FRIENDSHIP_PREFERENCES, item.profile.friendshipPreference)
                    : labelForEnum(RELATIONSHIP_INTENTIONS, item.profile.relationshipIntention)}
                </p>
                <div className="mt-auto flex items-center gap-2 pt-2">
                  <button
                    onClick={() => handleAction(item.profile.userId, "PASS")}
                    className="flex-1 rounded-full border border-white/15 py-2 text-xs font-semibold text-purple-100 hover:bg-rose-500/15 hover:text-rose-200"
                  >
                    Pass
                  </button>
                  <button
                    onClick={() => handleAction(item.profile.userId, "LIKE")}
                    className={`flex-1 rounded-full py-2 text-xs font-bold ${
                      mode === "FRIENDSHIP" ? "btn-friendship" : "btn-cupid"
                    }`}
                  >
                    {mode === "FRIENDSHIP" ? "Connect" : "Like"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <MatchCelebrationModal
        match={matchModal}
        myAvatar={user?.profile.avatarUrl || null}
        myName={user?.profile.fullName || ""}
        onClose={() => setMatchModal(null)}
      />

      <SafetyActionModal
        open={safetyModal.open}
        mode={safetyModal.mode}
        targetUserId={safetyModal.userId}
        targetName={safetyModal.name}
        onClose={() => setSafetyModal((s) => ({ ...s, open: false }))}
        onSuccess={() => {
          if (safetyModal.mode === "block") {
            setItems((curr) => curr.filter((x) => x.profile.userId !== safetyModal.userId));
          }
        }}
      />
    </AppShell>
  );
}
