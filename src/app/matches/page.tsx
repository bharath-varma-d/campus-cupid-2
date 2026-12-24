"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Ban, Flag, Heart, MessageCircle, UserX, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { SafetyActionModal } from "@/components/SafetyActionModal";
import { formatRelativeTime } from "@/lib/utils";
import type { PublicProfileDTO } from "@/lib/profile-helper";

interface MatchItem {
  id: string;
  mode: "DATING" | "FRIENDSHIP";
  compatibilityScore: number;
  explanations: Array<{ category: string; label: string }>;
  createdAt: string;
  conversationId: string | null;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  partner: PublicProfileDTO;
}

export default function MatchesPage() {
  const { user, pushToast } = useAuth();
  const [filter, setFilter] = useState<"ALL" | "DATING" | "FRIENDSHIP">("ALL");
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [safetyModal, setSafetyModal] = useState<{
    mode: "block" | "report";
    userId: string;
    name: string;
  } | null>(null);

  const loadMatches = useCallback(async () => {
    setLoading(true);
    try {
      const qs = filter === "ALL" ? "" : `?mode=${filter}`;
      const res = await fetch(`/api/matches${qs}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setMatches(data.matches || []);
      }
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    if (user) loadMatches();
  }, [user, loadMatches]);

  async function handleUnmatch(matchId: string, name: string) {
    const res = await fetch(`/api/matches/${matchId}`, { method: "DELETE" });
    if (res.ok) {
      setMatches((prev) => prev.filter((m) => m.id !== matchId));
      pushToast({ title: "Unmatched", body: `You unmatched with ${name}.`, variant: "info" });
    }
  }

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Your <span className="cupid-gradient-text">Matches</span>
          </h1>
          <p className="mt-1 text-xs text-purple-200/70">
            Everyone you&apos;ve mutually connected with across Dating & Friendship modes.
          </p>
        </div>
        <div className="inline-flex rounded-full bg-white/5 p-1 border border-white/10">
          {(["ALL", "DATING", "FRIENDSHIP"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setFilter(m)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                filter === m ? "bg-pink-500 text-white" : "text-purple-200/70"
              }`}
            >
              {m === "ALL" ? "All" : m === "DATING" ? "Dating" : "Friends"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-pink-400/30 border-t-pink-400" />
        </div>
      ) : matches.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <Heart className="mx-auto h-10 w-10 text-pink-400/70" />
          <h3 className="mt-3 font-display text-lg font-bold text-white">No matches yet</h3>
          <p className="mt-1.5 text-xs text-purple-200/70">
            Keep exploring Discover—mutual likes instantly appear here!
          </p>
          <Link href="/discover" className="btn-cupid mt-5 inline-block rounded-full px-6 py-2.5 text-xs font-bold">
            Discover People
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {matches.map((m) => (
            <div key={m.id} className="glass-panel rounded-3xl p-5 flex gap-4">
              <Link href={`/profile/${m.partner.userId}?mode=${m.mode}`} className="shrink-0">
                <img
                  src={m.partner.avatarUrl || "/demo-avatars/maya.svg"}
                  alt={m.partner.fullName}
                  className="h-24 w-20 rounded-2xl object-cover ring-1 ring-white/15"
                />
              </Link>
              <div className="min-w-0 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href={`/profile/${m.partner.userId}?mode=${m.mode}`}
                      className="font-display text-lg font-bold text-white flex items-center gap-1.5 hover:text-pink-200 truncate"
                    >
                      {m.partner.fullName}
                      {m.partner.campusVerified && (
                        <BadgeCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                      )}
                    </Link>
                    <p className="text-[11px] text-purple-200/70 truncate">
                      {m.partner.university}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      m.mode === "FRIENDSHIP"
                        ? "bg-cyan-500/20 text-cyan-200"
                        : "bg-pink-500/20 text-pink-200"
                    }`}
                  >
                    {m.mode === "FRIENDSHIP" ? (
                      <Users className="h-3 w-3" />
                    ) : (
                      <Heart className="h-3 w-3 fill-pink-300" />
                    )}
                    {m.compatibilityScore}%
                  </span>
                </div>

                <p className="mt-2 text-xs text-purple-100/75 line-clamp-1">
                  {m.lastMessagePreview ||
                    m.explanations[0]?.label ||
                    `Matched ${formatRelativeTime(m.createdAt)}`}
                </p>

                <div className="mt-auto pt-3 flex flex-wrap items-center gap-2">
                  {m.conversationId && (
                    <Link
                      href={`/chat/${m.conversationId}`}
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
                        m.mode === "FRIENDSHIP" ? "btn-friendship" : "btn-cupid"
                      }`}
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Chat
                    </Link>
                  )}
                  <button
                    onClick={() => handleUnmatch(m.id, m.partner.fullName)}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-[11px] font-medium text-purple-200/80 hover:text-white hover:bg-white/10"
                  >
                    <UserX className="h-3 w-3" /> Unmatch
                  </button>
                  <button
                    onClick={() =>
                      setSafetyModal({
                        mode: "block",
                        userId: m.partner.userId,
                        name: m.partner.fullName,
                      })
                    }
                    className="rounded-full p-1.5 text-purple-200/60 hover:text-rose-300"
                    title="Block"
                  >
                    <Ban className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() =>
                      setSafetyModal({
                        mode: "report",
                        userId: m.partner.userId,
                        name: m.partner.fullName,
                      })
                    }
                    className="rounded-full p-1.5 text-purple-200/60 hover:text-amber-300"
                    title="Report"
                  >
                    <Flag className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {safetyModal && (
        <SafetyActionModal
          open
          mode={safetyModal.mode}
          targetUserId={safetyModal.userId}
          targetName={safetyModal.name}
          onClose={() => setSafetyModal(null)}
          onSuccess={() => loadMatches()}
        />
      )}
    </AppShell>
  );
}
