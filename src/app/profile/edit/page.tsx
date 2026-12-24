"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, Eye, Save, Star, Trash2, UploadCloud } from "lucide-react";
import { AppShell } from "@/components/AppShell";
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

export default function EditProfilePage() {
  const { user, refreshUser, pushToast } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [interests, setInterests] = useState<InterestItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    gender: "PREFER_NOT_TO_SAY",
    pronouns: "",
    university: "",
    course: "",
    department: "",
    yearOfStudy: "",
    location: "",
    city: "",
    bio: "",
    hobbiesText: "",
    musicText: "",
    moviesText: "",
    sportsText: "",
    personalityTraits: [] as string[],
    lifestyle: {} as Record<string, string>,
    relationshipIntention: "OPEN_TO_BOTH",
    friendshipPreference: "STUDY_AND_SOCIAL",
    datingEnabled: true,
    friendshipEnabled: true,
    promptQuestion: PROFILE_PROMPTS[0] as string,
    promptAnswer: "",
    interestIds: [] as string[],
  });

  useEffect(() => {
    fetch("/api/interests")
      .then((r) => r.json())
      .then((d) => setInterests(d.interests || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user?.profile) return;
    setForm({
      fullName: user.profile.fullName,
      gender: user.profile.gender,
      pronouns: user.profile.pronouns || "",
      university: user.profile.university,
      course: user.profile.course,
      department: user.profile.department,
      yearOfStudy: user.profile.yearOfStudy,
      location: user.profile.location,
      city: user.profile.city,
      bio: user.profile.bio,
      hobbiesText: user.profile.hobbies.join(", "),
      musicText: user.profile.favouriteMusic.join(", "),
      moviesText: user.profile.favouriteMovies.join(", "),
      sportsText: user.profile.favouriteSports.join(", "),
      personalityTraits: user.profile.personalityTraits,
      lifestyle: user.profile.lifestyle || {},
      relationshipIntention: user.profile.relationshipIntention,
      friendshipPreference: user.profile.friendshipPreference,
      datingEnabled: user.profile.datingEnabled,
      friendshipEnabled: user.profile.friendshipEnabled,
      promptQuestion: user.profile.promptQuestion || PROFILE_PROMPTS[0],
      promptAnswer: user.profile.promptAnswer || "",
      interestIds: user.interests.map((i) => i.id),
    });
  }, [user]);

  const splitCsv = (val: string) =>
    val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          gender: form.gender,
          pronouns: form.pronouns || null,
          university: form.university,
          course: form.course,
          department: form.department,
          yearOfStudy: form.yearOfStudy,
          location: form.location,
          city: form.city,
          bio: form.bio,
          hobbies: splitCsv(form.hobbiesText),
          favouriteMusic: splitCsv(form.musicText),
          favouriteMovies: splitCsv(form.moviesText),
          favouriteSports: splitCsv(form.sportsText),
          personalityTraits: form.personalityTraits,
          lifestyle: form.lifestyle,
          relationshipIntention: form.relationshipIntention,
          friendshipPreference: form.friendshipPreference,
          datingEnabled: form.datingEnabled,
          friendshipEnabled: form.friendshipEnabled,
          promptQuestion: form.promptQuestion,
          promptAnswer: form.promptAnswer || null,
          interestIds: form.interestIds,
          isOnboarded: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save profile");
      await refreshUser();
      pushToast({ title: "Profile saved", body: "Your changes are live.", variant: "success" });
    } catch (err) {
      pushToast({
        title: "Save failed",
        body: err instanceof Error ? err.message : "Try again.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/profile/photos", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      await refreshUser();
      pushToast({ title: "Photo uploaded!", body: "Added to your profile gallery.", variant: "success" });
    } catch (err) {
      pushToast({
        title: "Upload failed",
        body: err instanceof Error ? err.message : "Use JPEG, PNG, or WebP under 5MB.",
        variant: "error",
      });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleSetPrimary(photoId: string) {
    const res = await fetch("/api/profile/photos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photoId }),
    });
    if (res.ok) {
      await refreshUser();
      pushToast({ title: "Main photo updated", body: "Displayed on your profile card.", variant: "success" });
    }
  }

  async function handleDeletePhoto(photoId: string) {
    const res = await fetch(`/api/profile/photos?id=${photoId}`, { method: "DELETE" });
    if (res.ok) {
      await refreshUser();
      pushToast({ title: "Photo removed", body: "Gallery updated.", variant: "info" });
    }
  }

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Edit <span className="cupid-gradient-text">Profile</span>
          </h1>
          <p className="mt-1 text-xs text-purple-200/70">
            Keep your photos, academic life, tastes, and intentions fresh.
          </p>
        </div>
        {user && (
          <Link
            href={`/profile/${user.id}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-purple-100 hover:bg-white/10"
          >
            <Eye className="h-3.5 w-3.5" /> Preview Public Card
          </Link>
        )}
      </div>

      {/* Photo Manager */}
      <div className="glass-panel rounded-3xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-pink-300" />
            <h2 className="font-display text-lg font-bold text-white">Profile Photographs</h2>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="btn-cupid inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold disabled:opacity-60"
          >
            <UploadCloud className="h-4 w-4" />
            {uploading ? "Uploading…" : "Upload Photo"}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleUploadPhoto}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {user?.photos.map((photo) => (
            <div
              key={photo.id}
              className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/15 bg-black/40"
            >
              <img src={photo.url} alt="" className="h-full w-full object-cover" />
              {photo.isPrimary && (
                <span className="absolute top-2 left-2 rounded-full bg-pink-500 px-2 py-0.5 text-[10px] font-bold text-white">
                  Main
                </span>
              )}
              {photo.moderationStatus === "PENDING" && (
                <span className="absolute bottom-2 left-2 right-2 rounded-lg bg-amber-500/85 px-2 py-0.5 text-[10px] font-bold text-black text-center">
                  In Review
                </span>
              )}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                {!photo.isPrimary && (
                  <button
                    type="button"
                    onClick={() => handleSetPrimary(photo.id)}
                    className="rounded-full bg-white/20 p-2 text-white hover:bg-pink-500"
                    title="Set as main photo"
                  >
                    <Star className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDeletePhoto(photo.id)}
                  className="rounded-full bg-white/20 p-2 text-white hover:bg-rose-600"
                  title="Delete photo"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
          {(user?.photos.length ?? 0) < 6 && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-purple-300/30 bg-white/[0.03] text-purple-200/70 hover:border-pink-400/60 hover:text-white transition"
            >
              <UploadCloud className="h-6 w-6" />
              <span className="text-[11px] font-semibold">Add Photo</span>
            </button>
          )}
        </div>
        <p className="mt-3 text-[11px] text-purple-200/55">
          Accepts JPEG, PNG, or WebP up to 5 MB (max 6 photos). Hover a photo to set as main or remove.
        </p>
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">Identity & Campus</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-purple-200">Full Name</label>
              <input
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="input-cupid"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-purple-200">Gender</label>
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
              <label className="mb-1 block text-xs font-semibold text-purple-200">Pronouns</label>
              <input
                value={form.pronouns}
                onChange={(e) => setForm({ ...form, pronouns: e.target.value })}
                className="input-cupid"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-purple-200">University</label>
              <input
                value={form.university}
                onChange={(e) => setForm({ ...form, university: e.target.value })}
                className="input-cupid"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-purple-200">Course</label>
              <input
                value={form.course}
                onChange={(e) => setForm({ ...form, course: e.target.value })}
                className="input-cupid"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-purple-200">Department</label>
              <input
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="input-cupid"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-purple-200">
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
              <label className="mb-1 block text-xs font-semibold text-purple-200">City</label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="input-cupid"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-purple-200">Bio</label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="input-cupid resize-none"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-purple-200">Prompt</label>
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
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-purple-200">
                Prompt Answer
              </label>
              <input
                value={form.promptAnswer}
                onChange={(e) => setForm({ ...form, promptAnswer: e.target.value })}
                className="input-cupid"
              />
            </div>
          </div>
        </div>

        {/* Modes & Intentions */}
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">Discovery Modes & Intentions</h2>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm text-purple-100 cursor-pointer">
              <input
                type="checkbox"
                checked={form.datingEnabled}
                onChange={(e) => setForm({ ...form, datingEnabled: e.target.checked })}
                className="h-4 w-4 accent-pink-500"
              />
              Show me in Dating Mode
            </label>
            <label className="flex items-center gap-2 text-sm text-purple-100 cursor-pointer">
              <input
                type="checkbox"
                checked={form.friendshipEnabled}
                onChange={(e) => setForm({ ...form, friendshipEnabled: e.target.checked })}
                className="h-4 w-4 accent-cyan-400"
              />
              Show me in Friendship Mode
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-purple-200">
                Relationship Intention
              </label>
              <select
                value={form.relationshipIntention}
                onChange={(e) => setForm({ ...form, relationshipIntention: e.target.value })}
                className="input-cupid"
              >
                {RELATIONSHIP_INTENTIONS.map((i) => (
                  <option key={i.value} value={i.value} className="bg-[#120822]">
                    {i.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-purple-200">
                Friendship Preference
              </label>
              <select
                value={form.friendshipPreference}
                onChange={(e) => setForm({ ...form, friendshipPreference: e.target.value })}
                className="input-cupid"
              >
                {FRIENDSHIP_PREFERENCES.map((i) => (
                  <option key={i.value} value={i.value} className="bg-[#120822]">
                    {i.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Interests, Tastes & Personality */}
        <div className="glass-panel rounded-3xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-white">Interests & Tastes</h2>
          <div className="flex flex-wrap gap-2">
            {interests.map((item) => {
              const active = form.interestIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      interestIds: active
                        ? p.interestIds.filter((x) => x !== item.id)
                        : [...p.interestIds, item.id],
                    }))
                  }
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition border ${
                    active
                      ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white border-pink-400/50"
                      : "bg-white/5 text-purple-100/75 border-white/10"
                  }`}
                >
                  {item.name}
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-purple-200">Hobbies</label>
              <input
                value={form.hobbiesText}
                onChange={(e) => setForm({ ...form, hobbiesText: e.target.value })}
                className="input-cupid"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-purple-200">
                Favourite Music
              </label>
              <input
                value={form.musicText}
                onChange={(e) => setForm({ ...form, musicText: e.target.value })}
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
                className="input-cupid"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-purple-200">Personality Traits</p>
            <div className="flex flex-wrap gap-2">
              {PERSONALITY_TRAITS.map((t) => {
                const active = form.personalityTraits.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        personalityTraits: active
                          ? p.personalityTraits.filter((x) => x !== t)
                          : [...p.personalityTraits, t],
                      }))
                    }
                    className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                      active
                        ? "bg-violet-600 text-white border-violet-300/60"
                        : "bg-white/5 text-purple-100/75 border-white/10"
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.keys(LIFESTYLE_OPTIONS) as Array<keyof typeof LIFESTYLE_OPTIONS>).map((key) => (
              <div key={key}>
                <label className="mb-1 block text-xs font-semibold capitalize text-purple-200">
                  {key.replace(/([A-Z])/g, " $1")}
                </label>
                <select
                  value={form.lifestyle[key] || LIFESTYLE_OPTIONS[key][0]}
                  onChange={(e) =>
                    setForm({ ...form, lifestyle: { ...form.lifestyle, [key]: e.target.value } })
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
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="btn-cupid inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-bold disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving…" : "Save Profile Changes"}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
