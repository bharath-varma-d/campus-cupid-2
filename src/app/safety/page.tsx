"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Flag, HeartHandshake, Lock, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

const GUIDELINES = [
  {
    icon: ShieldCheck,
    title: "Strictly 18+ Community",
    desc: "Campus Cupid is exclusively for adults aged 18 and older. Any account suspected of being underage is immediately suspended pending verification.",
  },
  {
    icon: HeartHandshake,
    title: "Respect & Consent Always",
    desc: "Treat romantic and platonic connections with kindness. Respect boundaries, honor Dating vs Friendship mode intentions, and never pressure anyone.",
  },
  {
    icon: CheckCircle2,
    title: "Authentic Profiles Only",
    desc: "Use your real name, current photos, and truthful academic details. Impersonation, catfishing, scams, and promotional spam are strictly prohibited.",
  },
  {
    icon: Lock,
    title: "Protect Personal Information",
    desc: "Never share financial details, passwords, or private dorm/room numbers with people you've just met. Meet in well-lit public campus spots first.",
  },
  {
    icon: AlertTriangle,
    title: "Zero Tolerance for Harassment",
    desc: "Hate speech, bullying, threats, stalking, and explicit unsolicited messages result in immediate removal from Campus Cupid.",
  },
  {
    icon: Flag,
    title: "Report & Block Anytime",
    desc: "Every profile, match, and chat includes confidential Report and Block buttons. Blocked users can never see or message you again.",
  },
];

export default function SafetyPage() {
  return (
    <div className="min-h-screen px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-10 flex items-center justify-between">
          <BrandLogo href="/" size="md" showTagline />
          <div className="flex gap-3">
            <Link
              href="/discover"
              className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              Open App
            </Link>
            <Link href="/register" className="btn-cupid rounded-full px-5 py-2 text-xs font-bold">
              Get Started
            </Link>
          </div>
        </header>

        <div className="glass-panel rounded-[2rem] p-7 sm:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs font-bold text-emerald-200">
            <ShieldCheck className="h-4 w-4" /> Trust & Safety Charter
          </span>
          <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-white">
            Safety & Community Guidelines
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-purple-100/80">
            Campus Cupid is designed to help college students build meaningful romantic and
            friendship connections inside a respectful, privacy-conscious environment. Compatibility
            scores are conversational highlights derived from shared profile preferences—never
            scientifically proven predictions.
          </p>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {GUIDELINES.map((g) => {
              const Icon = g.icon;
              return (
                <div
                  key={g.title}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-500/15 text-pink-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="font-display text-base font-bold text-white">{g.title}</h2>
                  <p className="text-xs leading-relaxed text-purple-100/75">{g.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-8 rounded-2xl border border-amber-400/25 bg-amber-500/10 p-5 text-xs leading-relaxed text-amber-100/90">
            <p className="font-bold text-amber-200 mb-1">In-Person Meetup Tips</p>
            <p>
              • Tell a trusted friend where you&apos;re going and who you&apos;re meeting. • Meet first
              at a public campus café, library lounge, or student union during daytime hours. • Arrange
              your own transportation and trust your instincts—leave anytime you feel uncomfortable.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
