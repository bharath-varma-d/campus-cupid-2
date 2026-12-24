"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Heart, Sparkles, Users, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { MatchCelebrationModal, type MatchModalData } from "@/components/MatchCelebrationModal";
import type { PublicProfileDTO } from "@/lib/profile-helper";
import type { CompatibilityResult } from "@/lib/matching";

interface LikeItem {
  id: string;
  mode: "DATING" | "FRIENDSHIP";
  action: string;
  createdAt: string;
  profile: PublicProfileDTO;
  compatibility?: CompatibilityResult | null;
}

export default function LikesPage() {
  const { user, pushToast } = useAuth();
  const [tab, setTab] = useState<"incoming" | "sent">("incoming");
  const [incoming, setIncoming] = useState<LikeItem[]>([]);
  const [sent, setSent] = useState<LikeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [matchModal, setMatchModal] = useState<MatchModalData | null>(null);

  const fetchLikes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/likes", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setIncoming(data.incoming || []);
        setSent(data.sent || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) fetchLikes();
  }, [user, fetchLikes]);

  async function respond(item: LikeItem, action: "LIKE" | "PASS") {
    try {
      const res = await fetch("/api/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: item.profile.userId,
          mode: item.mode,
          action,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setIncoming((prev) => prev.filter((x) => x.id !== item.id));
      if (data.matched && data.match) {
        setMatchModal({
          matchId: data.match.id,
          conversationId: data.match.conversationId,
          mode: item.mode,
          compatibilityScore: data.match.compatibilityScore,
          explanations: data.match.explanations || [],
          partner: data.match.partner,
        });
      } else {
        pushToast({ title: "Passed", body: "Removed from your incoming likes.", variant: "info" });
      }
    } catch (err) {
      pushToast({
        title: "Action failed",
        body: err instanceof Error ? err.message : "Try again",
        variant: "error",
      });
    }
  }

  const list = tab === "incoming" ? incoming : sent;

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Likes & <span className="cupid-gradient-text">Sparks</span>
          </h1>
          <p className="mt-1 text-xs text-purple-200/70">
            Like back to create an instant match and open private chat.
          </p>
        </div>

        <div className="inline-flex rounded-full bg-white/5 p-1 border border-white/10">
          <button
            onClick={() => setTab("incoming")}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              tab === "incoming" ? "bg-pink-500 text-white" : "text-purple-200/70"
            }`}
          >
            Liked You ({incoming.length})
          </button>
          <button
            onClick={() => setTab("sent")}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              tab === "sent" ? "bg-violet-600 text-white" : "text-purple-200/70"
            }`}
          >
            Sent ({sent.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-pink-400/30 border-t-pink-400" />
        </div>
      ) : list.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-pink-300/80" />
          <h3 className="mt-3 font-display text-lg font-bold text-white">
            {tab === "incoming" ? "No pending likes yet" : "No sent likes waiting"}
          </h3>
          <p className="mt-1.5 text-xs text-purple-200/70">
            Head to Discover to connect with more campus students!
          </p>
          <Link href="/discover" className="btn-cupid mt-5 inline-block rounded-full px-6 py-2.5 text-xs font-bold">
            Explore Discover
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((item) => (
            <div key={item.id} className="glass-panel overflow-hidden rounded-3xl flex flex-col">
              <Link
                href={`/profile/${item.profile.userId}?mode=${item.mode}`}
                className="relative h-64 block"
              >
                <img
                  src={item.profile.avatarUrl || "/demo-avatars/maya.svg"}
                  alt={item.profile.fullName}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b0516] via-transparent to-transparent" />
                <div className="absolute top-3 left-3 flex gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase backdrop-blur-md ${
                      item.mode === "FRIENDSHIP"
                        ? "bg-cyan-500/25 text-cyan-100 border border-cyan-400/35"
                        : "bg-pink-500/25 text-pink-100 border border-pink-400/35"
                    }`}
                  >
                    {item.mode === "FRIENDSHIP" ? "Friendship" : "Dating"}
                  </span>
                  {item.action === "SUPER_LIKE" && (
                    <span className="rounded-full bg-violet-600/80 px-2 py-0.5 text-[10px] font-bold text-white">
                      ★ Spark
                    </span>
                  )}
                </div>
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
              <div className="p-4 flex flex-col gap-3">
                {item.compatibility && (
                  <p className="text-xs font-semibold text-pink-200">
                    {item.compatibility.score}% compatibility estimate
                  </p>
                )}
                {tab === "incoming" ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => respond(item, "PASS")}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-rose-300 hover:bg-rose-500/15"
                      aria-label="Pass"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => respond(item, "LIKE")}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold ${
                        item.mode === "FRIENDSHIP" ? "btn-friendship" : "btn-cupid"
                      }`}
                    >
                      {item.mode === "FRIENDSHIP" ? (
                        <>
                          <Users className="h-3.5 w-3.5" /> Connect Back
                        </>
                      ) : (
                        <>
                          <Heart className="h-3.5 w-3.5 fill-white" /> Like Back
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-purple-200/65">Waiting for their response…</p>
                )}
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
    </AppShell>
  );
}
