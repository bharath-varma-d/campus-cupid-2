"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Compass,
  Heart,
  Lock,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Create Your Campus Profile",
    desc: "Verify you're 18+, pick your university, majors, music taste, hobbies, prompts, and set who can see each detail.",
    icon: BadgeCheck,
    glow: "from-pink-500/25 to-purple-600/15",
  },
  {
    step: "02",
    title: "Choose Dating or Friendship",
    desc: "Switch effortlessly between romantic sparks and platonic campus friendships—study partners, gym crews, and concert buddies.",
    icon: Compass,
    glow: "from-violet-500/25 to-cyan-500/15",
  },
  {
    step: "03",
    title: "Match With Real Context",
    desc: "Our multi-factor compatibility engine highlights shared interests, music, academics, and lifestyle—never vague black-box claims.",
    icon: Sparkles,
    glow: "from-fuchsia-500/25 to-pink-500/15",
  },
  {
    step: "04",
    title: "Chat Safely in Real Time",
    desc: "Instant WebSocket messaging with typing indicators, read receipts, emoji reactions, blocking, reporting, and active moderation.",
    icon: MessageCircle,
    glow: "from-indigo-500/25 to-violet-500/15",
  },
];

const SAFETY_PILLARS = [
  {
    icon: ShieldCheck,
    title: "Strictly 18+ & Verified",
    desc: "Server-side age enforcement and optional university email verification badges keep communities authentic.",
  },
  {
    icon: Lock,
    title: "Granular Privacy Controls",
    desc: "Toggle visibility for your age, campus, department, music, location, online status, or pause discovery anytime.",
  },
  {
    icon: Zap,
    title: "Zero-Tolerance Moderation",
    desc: "One-tap block, unmatch, and confidential reporting routed straight to the Trust & Safety admin console.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#090512]/72 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <BrandLogo href="/" size="md" />
          <nav className="hidden lg:flex items-center gap-8 text-sm font-medium text-purple-100/80 whitespace-nowrap">
            <a href="#how-it-works" className="hover:text-white transition">
              How It Works
            </a>
            <a href="#modes" className="hover:text-white transition">
              Dating & Friendship
            </a>
            <a href="#safety" className="hover:text-white transition">
              Safety
            </a>
            <Link href="/safety" className="hover:text-white transition">
              Guidelines
            </Link>
          </nav>
          <div className="flex items-center gap-2.5 shrink-0 whitespace-nowrap">
            <Link
              href="/login"
              className="rounded-full px-4 py-2 text-sm font-semibold text-purple-100 hover:bg-white/10 transition"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="btn-cupid inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-bold"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden px-5 pt-16 pb-20 sm:px-8 lg:pt-24 lg:pb-28">
        {/* Ambient blurred orbs */}
        <div className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-violet-600/25 blur-[120px] animate-pulse-glow" />
        <div className="pointer-events-none absolute top-20 right-1/6 h-80 w-80 rounded-full bg-pink-600/22 blur-[120px] animate-pulse-glow" />

        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-pink-400/30 bg-pink-500/10 px-4 py-1.5 text-xs font-semibold text-pink-200">
              <Sparkles className="h-3.5 w-3.5 text-pink-400" />
              Campus Cupid 2.0 · Built for University Connections
            </div>

            <h1 className="mt-6 font-display text-5xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Find Your <span className="cupid-gradient-text">Connection.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-purple-100/80 sm:text-lg">
              Where campus romance meets genuine friendship. Discover students who share your
              playlists, study rhythm, weekend adventures, and intentions—inside a private,
              safety-first platform crafted for college life.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/register"
                className="btn-cupid inline-flex items-center gap-2 rounded-full px-8 py-4 text-base font-bold"
              >
                Get Started Free
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full border border-purple-200/20 bg-white/[0.05] px-7 py-4 text-base font-semibold text-white hover:bg-white/[0.1] transition"
              >
                Sign In to Campus
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-6 text-xs text-purple-200/75">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Strictly 18+ Verified
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Heart className="h-4 w-4 text-pink-400" /> Dating & Friendship Modes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageCircle className="h-4 w-4 text-violet-300" /> Real-Time Private Chat
              </span>
            </div>
          </motion.div>

          {/* Interactive Hero Preview Stack */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.12 }}
            className="relative mx-auto w-full max-w-md lg:col-span-5"
          >
            {/* Background floating card */}
            <div className="hidden sm:block absolute -left-8 top-10 w-64 -rotate-6 rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-[#1b1238]/90 to-[#0e1e36]/90 p-4 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-500 to-cyan-400 flex items-center justify-center font-bold text-white text-sm">
                  CK
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Chloe, 21</p>
                  <p className="text-[11px] text-cyan-200/80">Friendship · Study Buddy</p>
                </div>
              </div>
              <p className="mt-2.5 text-[11px] text-purple-100/75">
                &ldquo;Late-night matcha + exam prep at the library?&rdquo;
              </p>
            </div>

            {/* Primary Showcase Card */}
            <div className="relative animate-float-slow overflow-hidden rounded-[2rem] border border-pink-400/30 bg-[#140a26] shadow-[0_30px_90px_rgba(236,72,153,0.28)]">
              <div className="relative h-[430px] w-full overflow-hidden">
                <img
                  src="/demo-avatars/maya.svg"
                  alt="Sample profile card preview"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b0516] via-[#0b0516]/25 to-transparent" />

                <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-3 py-1 text-[11px] font-bold text-pink-200 backdrop-blur-md border border-pink-400/30">
                    <Sparkles className="h-3 w-3 text-pink-400" /> 92% Shared Vibe
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 backdrop-blur-md border border-emerald-400/30">
                    <BadgeCheck className="h-3.5 w-3.5" /> Verified
                  </span>
                </div>

                <div className="absolute bottom-5 left-5 right-5">
                  <h3 className="font-display text-2xl font-extrabold text-white">
                    Maya Lin, <span className="font-normal text-purple-200">22</span>
                  </h3>
                  <p className="mt-0.5 text-xs text-purple-100/80">
                    B.Des Product Design · Horizon State University
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {["Indie Music", "Coffee Culture", "Travelling", "Photography"].map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between rounded-2xl bg-black/45 px-3.5 py-2.5 border border-white/10 backdrop-blur-md">
                    <span className="text-[11px] text-purple-100/85">
                      Both enjoy indie gigs & late-night coffee
                    </span>
                    <Heart className="h-4 w-4 fill-pink-500 text-pink-500 shrink-0" />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="px-5 py-20 sm:px-8 border-t border-white/[0.06]">
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-pink-400">
              How It Works
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Thoughtful matching built for real campus life
            </h2>
            <p className="mt-3 text-sm text-purple-100/75 sm:text-base">
              Four simple steps from creating your profile to grabbing coffee across the quad.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="glass-panel glass-panel-hover rounded-3xl p-6 relative overflow-hidden"
                >
                  <div
                    className={`pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-gradient-to-br ${item.glow} blur-2xl`}
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-pink-300 border border-white/10">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-display text-2xl font-extrabold text-white/15">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-purple-100/70">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dual Modes Showcase */}
      <section id="modes" className="px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl grid gap-8 lg:grid-cols-2">
          <div className="relative overflow-hidden rounded-[2rem] border border-pink-400/25 bg-gradient-to-br from-[#2a0f3b] via-[#1a0b2e] to-[#0e0619] p-8 sm:p-10">
            <div className="inline-flex items-center gap-2 rounded-full bg-pink-500/20 px-3.5 py-1 text-xs font-bold text-pink-200 border border-pink-400/30">
              <Heart className="h-3.5 w-3.5 fill-pink-400 text-pink-400" />
              Dating Mode
            </div>
            <h3 className="mt-5 font-display text-3xl font-extrabold text-white">
              Meaningful <span className="cupid-gradient-text">campus romance</span>
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-purple-100/75">
              Connect with students who match your relationship intentions, music taste, lifestyle
              rhythm, and personality energy—with clear compatibility explanations on every profile.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-purple-100/85">
              <li>• Filter by age range, department, interests & relationship goal</li>
              <li>• Smooth swipe-inspired discovery & super sparks</li>
              <li>• Animated mutual match celebrations & private chat</li>
            </ul>
            <Link
              href="/register"
              className="btn-cupid mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold"
            >
              Try Dating Mode <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="relative overflow-hidden rounded-[2rem] border border-cyan-400/25 bg-gradient-to-br from-[#131d40] via-[#140e30] to-[#09081a] p-8 sm:p-10">
            <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/20 px-3.5 py-1 text-xs font-bold text-cyan-200 border border-cyan-400/30">
              <Users className="h-3.5 w-3.5 text-cyan-300" />
              Friendship Mode
            </div>
            <h3 className="mt-5 font-display text-3xl font-extrabold text-white">
              Find your <span className="friendship-gradient-text">college crew</span>
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-purple-100/75">
              New on campus or looking to expand your circle? Keep platonic connections completely
              distinct with dedicated study, gym, gaming, club, and travel goals.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-purple-100/85">
              <li className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-cyan-300" /> Study partners & project collaborators
              </li>
              <li className="flex items-center gap-2">
                <Users className="h-4 w-4 text-cyan-300" /> Gym buddies, gaming crews & weekend trips
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-cyan-300" /> Completely separate feed from Dating Mode
              </li>
            </ul>
            <Link
              href="/register"
              className="btn-friendship mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold"
            >
              Try Friendship Mode <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Safety Section */}
      <section id="safety" className="px-5 py-20 sm:px-8 border-t border-white/[0.06]">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-300">
              Safety & Privacy First
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Designed for respect, consent, and peace of mind
            </h2>
            <p className="mt-3 text-sm text-purple-100/75 sm:text-base">
              Compatibility scores highlight shared profile details—never scientific predictions—and
              you always stay in control of who sees you.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {SAFETY_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="glass-panel rounded-3xl p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-white">{pillar.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-purple-100/70">{pillar.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-5 pb-20 sm:px-8">
        <div className="mx-auto max-w-5xl rounded-[2.5rem] border border-pink-400/30 bg-gradient-to-r from-purple-900/60 via-fuchsia-900/50 to-indigo-900/60 p-10 text-center shadow-2xl sm:p-14">
          <h2 className="font-display text-3xl font-extrabold text-white sm:text-5xl">
            Ready to meet your campus match?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm text-purple-100/80 sm:text-base">
            Create your free Campus Cupid 2.0 profile in under two minutes. Strictly for adults aged
            18 and above.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/register"
              className="btn-cupid inline-flex items-center gap-2 rounded-full px-8 py-4 text-base font-bold"
            >
              Join Campus Cupid
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="/safety"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-7 py-4 text-sm font-semibold text-white hover:bg-white/10 transition"
            >
              Read Community Guidelines
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-white/[0.08] bg-[#07030f] px-5 py-10 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <BrandLogo size="sm" showTagline />
            <p className="mt-2 text-xs text-purple-200/55">
              Campus Cupid 2.0 — Rebuilt from the original Campus Cupid college matchmaking concept.
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-xs font-medium text-purple-200/70">
            <Link href="/register" className="hover:text-white">
              Create Account
            </Link>
            <Link href="/login" className="hover:text-white">
              Sign In
            </Link>
            <Link href="/safety" className="hover:text-white">
              Safety & Guidelines
            </Link>
            <Link href="/privacy" className="hover:text-white">
              Privacy Controls
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
