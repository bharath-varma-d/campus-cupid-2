"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Heart, Sparkles, Users } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/components/AuthProvider";
import {
  FRIENDSHIP_PREFERENCES,
  GENDERS,
  LIFESTYLE_OPTIONS,
  PERSONALITY_TRAITS,
  PROFILE_PROMPTS,
  RELATIONSHIP_INTENTIONS,
  YEAR_OF_STUDY,
} from "@/lib/constants";

interface InterestItem {
  id: string;
  name: string;
  category: string;
}

export default function OnboardingPage() {
  const { user, loading, refreshUser, pushToast } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [interestsCatalog, setInterestsCatalog] = useState<InterestItem[]>([]);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    datingEnabled: true,
    friendshipEnabled: true,
    activeMode: "DATING" as "DATING" | "FRIENDSHIP",
    gender: "PREFER_NOT_TO_SAY",
    pronouns: "",
    course: "",
    department: "",
    yearOfStudy: "Sophomore (2nd Year)",
    location: "",
    city: "",
    bio: "",
    relationshipIntention: "OPEN_TO_BOTH",
    friendshipPreference: "STUDY_AND_SOCIAL",
    interestIds: [] as string[],
    hobbiesText: "",
    musicText: "",
    moviesText: "",
    sportsText: "",
    personalityTraits: [] as string[],
    lifestyle: {
      sleepSchedule: "Balanced",
      studyStyle: "Coffee Shop",
      socialEnergy: "Balanced",
      fitness: "Active Outdoors",
      weekendVibe: "Cafés & Bookstores",
    },
    promptQuestion: PROFILE_PROMPTS[0] as string,
    promptAnswer: "",
  });

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
    if (user?.profile) {
      setForm((prev) => ({
        ...prev,
        datingEnabled: user.profile.datingEnabled,
        friendshipEnabled: user.profile.friendshipEnabled,
        activeMode: user.profile.activeMode,
        gender: user.profile.gender,
        pronouns: user.profile.pronouns || "",
        course: user.profile.course === "Undeclared" ? "" : user.profile.course,
        department: user.profile.department === "General Studies" ? "" : user.profile.department,
        yearOfStudy: user.profile.yearOfStudy || prev.yearOfStudy,
        location: user.profile.location === "Campus Area" ? "" : user.profile.location,
        city: user.profile.city || "",
        bio: user.profile.bio || "",
        relationshipIntention: user.profile.relationshipIntention,
        friendshipPreference: user.profile.friendshipPreference,
        interestIds: user.interests.map((i) => i.id),
        hobbiesText: user.profile.hobbies.join(", "),
        musicText: user.profile.favouriteMusic.join(", "),
        moviesText: user.profile.favouriteMovies.join(", "),
        sportsText: user.profile.favouriteSports.join(", "),
        personalityTraits: user.profile.personalityTraits,
        promptQuestion: user.profile.promptQuestion || prev.promptQuestion,
        promptAnswer: user.profile.promptAnswer || "",
      }));
    }
  }, [loading, user, router]);

  useEffect(() => {
    fetch("/api/interests")
      .then((r) => r.json())
      .then((d) => setInterestsCatalog(d.interests || []))
      .catch(() => {});
  }, []);

  const toggleInterest = (id: string) => {
    setForm((prev) => ({
      ...prev,
      interestIds: prev.interestIds.includes(id)
        ? prev.interestIds.filter((x) => x !== id)
        : prev.interestIds.length < 12
          ? [...prev.interestIds, id]
          : prev.interestIds,
    }));
  };

  const toggleTrait = (trait: string) => {
    setForm((prev) => ({
      ...prev,
      personalityTraits: prev.personalityTraits.includes(trait)
        ? prev.personalityTraits.filter((x) => x !== trait)
        : prev.personalityTraits.length < 6
          ? [...prev.personalityTraits, trait]
          : prev.personalityTraits,
    }));
  };

  const splitCsv = (val: string) =>
    val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  async function handleFinish() {
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          datingEnabled: form.datingEnabled,
          friendshipEnabled: form.friendshipEnabled,
          activeMode: form.datingEnabled ? form.activeMode : "FRIENDSHIP",
          gender: form.gender,
          pronouns: form.pronouns || null,
          course: form.course || "Student",
          department: form.department || "General Studies",
          yearOfStudy: form.yearOfStudy,
          location: form.location || "Campus",
          city: form.city,
          bio: form.bio,
          relationshipIntention: form.relationshipIntention,
          friendshipPreference: form.friendshipPreference,
          interestIds: form.interestIds,
          hobbies: splitCsv(form.hobbiesText),
          favouriteMusic: splitCsv(form.musicText),
          favouriteMovies: splitCsv(form.moviesText),
          favouriteSports: splitCsv(form.sportsText),
          personalityTraits: form.personalityTraits,
          lifestyle: form.lifestyle,
          promptQuestion: form.promptQuestion,
          promptAnswer: form.promptAnswer || null,
          isOnboarded: true,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Could not save profile");
      }
      await refreshUser();
      pushToast({
        title: "You're all set!",
        body: "Welcome to Campus Cupid discovery.",
        variant: "success",
      });
      router.push("/discover");
    } catch (err) {
      pushToast({
        title: "Save failed",
        body: err instanceof Error ? err.message : "Please try again",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading || !user) return null;

  return (
    <div className="min-h-screen px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center justify-between">
          <BrandLogo size="sm" />
          <span className="text-xs font-semibold text-purple-200/75">Step {step} of 4</span>
        </div>

        {/* Progress Bar */}
        <div className="mb-7 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 transition-all duration-300"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        <div className="glass-panel rounded-3xl p-6 sm:p-9">
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  What brings you here?
                </h1>
                <p className="mt-1.5 text-sm text-purple-100/70">
                  Enable one or both modes—you can change this anytime.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      datingEnabled: !p.datingEnabled || !p.friendshipEnabled,
                    }))
                  }
                  className={`rounded-2xl border p-5 text-left transition ${
                    form.datingEnabled
                      ? "border-pink-400/60 bg-pink-500/15"
                      : "border-white/10 bg-white/[0.03]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Heart className="h-6 w-6 text-pink-400" />
                    {form.datingEnabled && <Check className="h-5 w-5 text-pink-300" />}
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-white">Dating Mode</h3>
                  <p className="mt-1 text-xs text-purple-100/70">
                    Romantic matches tailored to your intentions, interests & personality.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      friendshipEnabled: !p.friendshipEnabled || !p.datingEnabled,
                    }))
                  }
                  className={`rounded-2xl border p-5 text-left transition ${
                    form.friendshipEnabled
                      ? "border-cyan-400/60 bg-cyan-500/15"
                      : "border-white/10 bg-white/[0.03]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Users className="h-6 w-6 text-cyan-300" />
                    {form.friendshipEnabled && <Check className="h-5 w-5 text-cyan-200" />}
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-white">
                    Friendship Mode
                  </h3>
                  <p className="mt-1 text-xs text-purple-100/70">
                    Meet study partners, gym buddies, event crews, and lifelong friends.
                  </p>
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-purple-200">
                    Relationship Intention
                  </label>
                  <select
                    value={form.relationshipIntention}
                    onChange={(e) => setForm({ ...form, relationshipIntention: e.target.value })}
                    className="input-cupid"
                  >
                    {RELATIONSHIP_INTENTIONS.map((item) => (
                      <option key={item.value} value={item.value} className="bg-[#120822]">
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-purple-200">
                    Friendship Goal
                  </label>
                  <select
                    value={form.friendshipPreference}
                    onChange={(e) => setForm({ ...form, friendshipPreference: e.target.value })}
                    className="input-cupid"
                  >
                    {FRIENDSHIP_PREFERENCES.map((item) => (
                      <option key={item.value} value={item.value} className="bg-[#120822]">
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  Campus & basics
                </h1>
                <p className="mt-1 text-sm text-purple-100/70">
                  Help fellow students recognize your academic world.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-purple-200">Gender</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="input-cupid"
                  >
                    {GENDERS.map((g) => (
                      <option key={g.value} value={g.value} className="bg-[#120822]">
                        {g.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-purple-200">
                    Pronouns (optional)
                  </label>
                  <input
                    value={form.pronouns}
                    onChange={(e) => setForm({ ...form, pronouns: e.target.value })}
                    placeholder="she/her, he/him, they/them"
                    className="input-cupid"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-purple-200">
                    Course / Major
                  </label>
                  <input
                    value={form.course}
                    onChange={(e) => setForm({ ...form, course: e.target.value })}
                    placeholder="B.Tech Computer Science"
                    className="input-cupid"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-purple-200">
                    Department
                  </label>
                  <input
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="Computer Science"
                    className="input-cupid"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-purple-200">
                    Year of Study
                  </label>
                  <select
                    value={form.yearOfStudy}
                    onChange={(e) => setForm({ ...form, yearOfStudy: e.target.value })}
                    className="input-cupid"
                  >
                    {YEAR_OF_STUDY.map((y) => (
                      <option key={y} value={y} className="bg-[#120822]">
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-purple-200">
                    City / Campus Area
                  </label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Austin"
                    className="input-cupid"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-purple-200">
                  Short bio
                </label>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="Share what makes you laugh, your favourite spot on campus, or what you're excited to try…"
                  className="input-cupid resize-none"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  Pick your interests
                </h1>
                <p className="mt-1 text-sm text-purple-100/70">
                  Choose up to 12 ({form.interestIds.length}/12 selected) to power compatibility
                  explanations.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 max-h-64 overflow-y-auto pr-1">
                {interestsCatalog.map((item) => {
                  const active = form.interestIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleInterest(item.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition border ${
                        active
                          ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white border-pink-400/50"
                          : "bg-white/5 text-purple-100/80 border-white/10 hover:border-purple-300/40"
                      }`}
                    >
                      {item.name}
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-purple-200">
                    Favourite Music (comma separated)
                  </label>
                  <input
                    value={form.musicText}
                    onChange={(e) => setForm({ ...form, musicText: e.target.value })}
                    placeholder="Indie, R&B, Tame Impala"
                    className="input-cupid"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-purple-200">
                    Favourite Movies
                  </label>
                  <input
                    value={form.moviesText}
                    onChange={(e) => setForm({ ...form, moviesText: e.target.value })}
                    placeholder="Interstellar, Past Lives"
                    className="input-cupid"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-purple-200">
                    Hobbies
                  </label>
                  <input
                    value={form.hobbiesText}
                    onChange={(e) => setForm({ ...form, hobbiesText: e.target.value })}
                    placeholder="Travelling, Sketching, Cooking"
                    className="input-cupid"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-purple-200">
                    Favourite Sports
                  </label>
                  <input
                    value={form.sportsText}
                    onChange={(e) => setForm({ ...form, sportsText: e.target.value })}
                    placeholder="Badminton, Running, Basketball"
                    className="input-cupid"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  Personality & vibe
                </h1>
                <p className="mt-1 text-sm text-purple-100/70">
                  Select up to 6 traits ({form.personalityTraits.length}/6) and add a profile prompt.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {PERSONALITY_TRAITS.map((trait) => {
                  const active = form.personalityTraits.includes(trait);
                  return (
                    <button
                      key={trait}
                      type="button"
                      onClick={() => toggleTrait(trait)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition border ${
                        active
                          ? "bg-violet-600 text-white border-violet-300/60"
                          : "bg-white/5 text-purple-100/75 border-white/10"
                      }`}
                    >
                      {trait}
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {(Object.keys(LIFESTYLE_OPTIONS) as Array<keyof typeof LIFESTYLE_OPTIONS>).map(
                  (key) => (
                    <div key={key}>
                      <label className="mb-1 block text-xs font-semibold capitalize text-purple-200">
                        {key.replace(/([A-Z])/g, " $1")}
                      </label>
                      <select
                        value={form.lifestyle[key]}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            lifestyle: { ...form.lifestyle, [key]: e.target.value },
                          })
                        }
                        className="input-cupid"
                      >
                        {LIFESTYLE_OPTIONS[key].map((opt) => (
                          <option key={opt} value={opt} className="bg-[#120822]">
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  )
                )}
              </div>

              <div className="rounded-2xl border border-pink-400/20 bg-pink-500/5 p-4 space-y-2.5">
                <label className="block text-xs font-semibold text-pink-200">
                  Icebreaker prompt
                </label>
                <select
                  value={form.promptQuestion}
                  onChange={(e) => setForm({ ...form, promptQuestion: e.target.value })}
                  className="input-cupid"
                >
                  {PROFILE_PROMPTS.map((q) => (
                    <option key={q} value={q} className="bg-[#120822]">
                      {q}
                    </option>
                  ))}
                </select>
                <input
                  value={form.promptAnswer}
                  onChange={(e) => setForm({ ...form, promptAnswer: e.target.value })}
                  placeholder="Write something memorable to spark conversations…"
                  className="input-cupid"
                />
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="mt-8 flex items-center justify-between pt-5 border-t border-white/10">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2.5 text-sm font-semibold text-purple-100 hover:bg-white/10 disabled:opacity-35"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(4, s + 1))}
                className="btn-cupid inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
              >
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleFinish}
                className="btn-cupid inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-bold disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {saving ? "Saving…" : "Launch Campus Cupid"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
