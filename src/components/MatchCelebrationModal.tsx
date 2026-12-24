"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, MessageCircle, Sparkles, Users, X } from "lucide-react";

export interface MatchModalData {
  matchId: string;
  conversationId: string;
  mode: "DATING" | "FRIENDSHIP";
  compatibilityScore: number;
  explanations: Array<{ category: string; label: string }>;
  partner: {
    userId: string;
    fullName: string;
    avatarUrl: string | null;
    university: string | null;
  };
}

interface MatchCelebrationModalProps {
  match: MatchModalData | null;
  myAvatar: string | null;
  myName: string;
  onClose: () => void;
}

export function MatchCelebrationModal({
  match,
  myAvatar,
  myName,
  onClose,
}: MatchCelebrationModalProps) {
  return (
    <AnimatePresence>
      {match && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-lg"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.78, opacity: 0, y: 24 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.88, opacity: 0, y: 16 }}
            transition={{ type: "spring", damping: 18, stiffness: 260 }}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-pink-400/35 bg-gradient-to-b from-[#231040] via-[#150928] to-[#0b0516] p-7 text-center shadow-[0_30px_100px_rgba(236,72,153,0.38)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Ambient animated sparkles */}
            <div className="pointer-events-none absolute -top-20 -left-20 h-48 w-48 rounded-full bg-pink-500/30 blur-3xl animate-pulse-glow" />
            <div className="pointer-events-none absolute -bottom-20 -right-20 h-48 w-48 rounded-full bg-violet-500/35 blur-3xl animate-pulse-glow" />

            <button
              onClick={onClose}
              className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-purple-100 hover:bg-white/20"
              aria-label="Close match dialog"
            >
              <X className="h-4 w-4" />
            </button>

            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.15, type: "spring", stiffness: 320 }}
              className={`mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold tracking-wider uppercase ${
                match.mode === "FRIENDSHIP"
                  ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/30"
                  : "bg-pink-500/20 text-pink-200 border border-pink-400/35"
              }`}
            >
              {match.mode === "FRIENDSHIP" ? (
                <>
                  <Users className="h-3.5 w-3.5" /> New Friendship Match!
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" /> It&apos;s a Mutual Match!
                </>
              )}
            </motion.div>

            <h2 className="font-display text-3xl font-extrabold text-white">
              {match.mode === "FRIENDSHIP" ? (
                <span className="friendship-gradient-text">You Clicked!</span>
              ) : (
                <span className="cupid-gradient-text">Sparks Flew!</span>
              )}
            </h2>
            <p className="mt-2 text-sm text-purple-100/80">
              You and <span className="font-semibold text-white">{match.partner.fullName}</span> both
              liked each other.
            </p>

            {/* Overlapping Avatars */}
            <div className="my-7 flex items-center justify-center">
              <motion.img
                initial={{ x: -35, rotate: -10, opacity: 0 }}
                animate={{ x: 10, rotate: -6, opacity: 1 }}
                transition={{ delay: 0.12, type: "spring" }}
                src={myAvatar || "/demo-avatars/maya.svg"}
                alt={myName}
                className="h-28 w-28 rounded-3xl object-cover ring-4 ring-pink-500/60 shadow-2xl"
              />
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.25, type: "spring", stiffness: 360 }}
                className={`z-10 flex h-12 w-12 items-center justify-center rounded-full shadow-xl ring-4 ring-[#150928] ${
                  match.mode === "FRIENDSHIP"
                    ? "bg-gradient-to-br from-violet-500 to-cyan-400"
                    : "bg-gradient-to-br from-pink-500 to-purple-600"
                }`}
              >
                <Heart className="h-6 w-6 fill-white text-white" />
              </motion.div>
              <motion.img
                initial={{ x: 35, rotate: 10, opacity: 0 }}
                animate={{ x: -10, rotate: 6, opacity: 1 }}
                transition={{ delay: 0.12, type: "spring" }}
                src={match.partner.avatarUrl || "/demo-avatars/arjun.svg"}
                alt={match.partner.fullName}
                className="h-28 w-28 rounded-3xl object-cover ring-4 ring-violet-400/60 shadow-2xl"
              />
            </div>

            <div className="mb-5 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-left">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-purple-100">Compatibility Estimate</span>
                <span className="font-display text-base font-extrabold text-pink-300">
                  {match.compatibilityScore}%
                </span>
              </div>
              {match.explanations.slice(0, 2).map((ex, i) => (
                <p key={i} className="mt-1 text-xs text-purple-200/75">
                  • {ex.label}
                </p>
              ))}
            </div>

            <div className="flex flex-col gap-2.5">
              <Link
                href={`/chat/${match.conversationId}`}
                className={`flex items-center justify-center gap-2 rounded-full py-3 text-sm font-bold ${
                  match.mode === "FRIENDSHIP" ? "btn-friendship" : "btn-cupid"
                }`}
              >
                <MessageCircle className="h-4 w-4" />
                Send a Message
              </Link>
              <button
                onClick={onClose}
                className="rounded-full border border-white/15 bg-white/5 py-2.5 text-sm font-semibold text-purple-100 hover:bg-white/10 transition"
              >
                Keep Discovering
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
