"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Bell,
  KeyRound,
  Laptop,
  LogOut,
  MailCheck,
  Sliders,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";

interface SessionItem {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  isCurrent: boolean;
}

export default function SettingsPage() {
  const { user, refreshUser, logout, pushToast } = useAuth();
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);
  const [passForm, setPassForm] = useState({ currentPassword: "", newPassword: "" });
  const [deleteConfirm, setDeleteConfirm] = useState("");

  const [prefs, setPrefs] = useState({
    minAge: 18,
    maxAge: 28,
    maxDistanceKm: 40,
    sameUniversityOnly: false,
    personalityFocus: "BALANCED",
    emailNotifications: true,
    matchAlerts: true,
    messageAlerts: true,
    likeAlerts: true,
    securityAlerts: true,
    showReadReceipts: true,
  });

  useEffect(() => {
    if (user?.preferences) {
      setPrefs({
        minAge: user.preferences.minAge,
        maxAge: user.preferences.maxAge,
        maxDistanceKm: user.preferences.maxDistanceKm,
        sameUniversityOnly: user.preferences.sameUniversityOnly,
        personalityFocus: user.preferences.personalityFocus,
        emailNotifications: user.preferences.emailNotifications,
        matchAlerts: user.preferences.matchAlerts,
        messageAlerts: user.preferences.messageAlerts,
        likeAlerts: user.preferences.likeAlerts,
        securityAlerts: user.preferences.securityAlerts,
        showReadReceipts: user.preferences.showReadReceipts,
      });
    }
    fetch("/api/auth/sessions")
      .then((r) => (r.ok ? r.json() : { sessions: [] }))
      .then((d) => setSessions(d.sessions || []))
      .catch(() => {});
  }, [user]);

  async function savePreferences() {
    const res = await fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(prefs),
    });
    if (res.ok) {
      await refreshUser();
      pushToast({ title: "Preferences saved", body: "Updated successfully.", variant: "success" });
    }
  }

  async function resendVerification() {
    const res = await fetch("/api/auth/verify-email", { method: "PUT" });
    const data = await res.json();
    if (res.ok) {
      if (data.devVerificationUrl) setDevVerifyUrl(data.devVerificationUrl);
      pushToast({
        title: "Verification email generated",
        body: data.sent ? "Check your inbox." : "Link shown below (dev mode).",
        variant: "success",
      });
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(passForm),
    });
    const data = await res.json();
    if (res.ok) {
      setPassForm({ currentPassword: "", newPassword: "" });
      pushToast({ title: "Password updated", body: data.message, variant: "success" });
    } else {
      pushToast({ title: "Update failed", body: data.error, variant: "error" });
    }
  }

  async function revokeOtherSessions() {
    const res = await fetch("/api/auth/sessions", { method: "DELETE" });
    if (res.ok) {
      setSessions((prev) => prev.filter((s) => s.isCurrent));
      pushToast({ title: "Signed out other devices", body: "Only this device remains active.", variant: "success" });
    }
  }

  async function deleteAccount() {
    if (deleteConfirm !== "DELETE") return;
    const res = await fetch("/api/profile", { method: "DELETE" });
    if (res.ok) {
      await logout();
      router.push("/");
    }
  }

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
          Account <span className="cupid-gradient-text">Settings</span>
        </h1>
        <p className="mt-1 text-xs text-purple-200/70">
          Manage verification, matchmaking preferences, alerts, security, and account data.
        </p>
      </div>

      <div className="space-y-6">
        {/* Verification Status */}
        <div className="glass-panel rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300">
              {user?.emailVerified ? (
                <BadgeCheck className="h-5 w-5" />
              ) : (
                <MailCheck className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">{user?.email}</h2>
              <p className="text-xs text-purple-200/75">
                {user?.emailVerified
                  ? user.campusVerified
                    ? "Email & Campus Verified ✓"
                    : "Email verified"
                  : "Email not yet verified"}
              </p>
              {devVerifyUrl && (
                <a href={devVerifyUrl} className="mt-2 block text-xs text-pink-300 underline break-all">
                  Dev Verify Link: {devVerifyUrl}
                </a>
              )}
            </div>
          </div>
          {!user?.emailVerified && (
            <button
              onClick={resendVerification}
              className="btn-cupid rounded-full px-5 py-2 text-xs font-bold shrink-0"
            >
              Send Verification Link
            </button>
          )}
        </div>

        {/* Matchmaking Preferences */}
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-pink-300" />
            <h2 className="font-display text-lg font-bold text-white">Matchmaking Preferences</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-purple-200">Min Age</label>
              <input
                type="number"
                min={18}
                max={80}
                value={prefs.minAge}
                onChange={(e) => setPrefs({ ...prefs, minAge: Number(e.target.value) })}
                className="input-cupid"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-purple-200">Max Age</label>
              <input
                type="number"
                min={18}
                max={99}
                value={prefs.maxAge}
                onChange={(e) => setPrefs({ ...prefs, maxAge: Number(e.target.value) })}
                className="input-cupid"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-purple-200">Max Distance (km)</label>
              <input
                type="number"
                min={1}
                max={500}
                value={prefs.maxDistanceKm}
                onChange={(e) => setPrefs({ ...prefs, maxDistanceKm: Number(e.target.value) })}
                className="input-cupid"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-purple-200">Personality Focus</label>
              <select
                value={prefs.personalityFocus}
                onChange={(e) => setPrefs({ ...prefs, personalityFocus: e.target.value })}
                className="input-cupid"
              >
                <option value="BALANCED" className="bg-[#120822]">
                  Balanced
                </option>
                <option value="SIMILAR" className="bg-[#120822]">
                  Similar Energies
                </option>
                <option value="COMPLEMENTARY" className="bg-[#120822]">
                  Opposites Attract
                </option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-purple-100 cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.sameUniversityOnly}
              onChange={(e) => setPrefs({ ...prefs, sameUniversityOnly: e.target.checked })}
              className="h-4 w-4 accent-pink-500"
            />
            Only discover students from my university
          </label>
        </div>

        {/* Notifications */}
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-violet-300" />
            <h2 className="font-display text-lg font-bold text-white">Alerts & Receipts</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { key: "matchAlerts", label: "New match notifications" },
              { key: "messageAlerts", label: "New message alerts" },
              { key: "likeAlerts", label: "Someone liked your profile" },
              { key: "securityAlerts", label: "Account security alerts" },
              { key: "emailNotifications", label: "Optional email notifications" },
              { key: "showReadReceipts", label: "Send chat read receipts" },
            ].map((item) => (
              <label key={item.key} className="flex items-center gap-2.5 text-sm text-purple-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs[item.key as keyof typeof prefs] as boolean}
                  onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                  className="h-4 w-4 accent-pink-500"
                />
                {item.label}
              </label>
            ))}
          </div>
          <button
            onClick={savePreferences}
            className="btn-cupid rounded-full px-6 py-2.5 text-xs font-bold"
          >
            Save Preferences
          </button>
        </div>

        {/* Change Password */}
        <form onSubmit={changePassword} className="glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-pink-300" />
            <h2 className="font-display text-lg font-bold text-white">Change Password</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              required
              type="password"
              value={passForm.currentPassword}
              onChange={(e) => setPassForm({ ...passForm, currentPassword: e.target.value })}
              placeholder="Current password"
              className="input-cupid"
            />
            <input
              required
              type="password"
              value={passForm.newPassword}
              onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })}
              placeholder="New password (8+ chars, A-Z, a-z, 0-9)"
              className="input-cupid"
            />
          </div>
          <button type="submit" className="btn-cupid rounded-full px-6 py-2.5 text-xs font-bold">
            Update Password
          </button>
        </form>

        {/* Sessions */}
        <div className="glass-panel rounded-3xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Laptop className="h-5 w-5 text-cyan-300" />
              <h2 className="font-display text-lg font-bold text-white">Active Sessions</h2>
            </div>
            {sessions.length > 1 && (
              <button
                onClick={revokeOtherSessions}
                className="text-xs font-semibold text-pink-300 hover:underline"
              >
                Sign out other devices
              </button>
            )}
          </div>
          <div className="space-y-2">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate text-purple-100">{s.userAgent || "Web Browser"}</p>
                  <p className="text-purple-200/55">IP: {s.ipAddress || "unknown"}</p>
                </div>
                {s.isCurrent && (
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
                    This device
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Sign Out */}
        <div className="glass-panel rounded-3xl p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-500/20 text-purple-200">
              <LogOut className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">Sign Out</h2>
              <p className="text-xs text-purple-200/70">End your current session on this device.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            className="rounded-full border border-white/15 bg-white/5 px-5 py-2 text-xs font-bold text-white hover:bg-white/10 transition shrink-0"
          >
            Sign Out
          </button>
        </div>

        {/* Danger Zone: Account Deletion */}
        <div className="rounded-3xl border border-rose-500/35 bg-rose-950/20 p-6 space-y-3">
          <div className="flex items-center gap-2 text-rose-300">
            <Trash2 className="h-5 w-5" />
            <h2 className="font-display text-lg font-bold">Delete Account</h2>
          </div>
          <p className="text-xs text-rose-100/75">
            Permanently deletes your profile, photos, likes, matches, and messages. This action
            cannot be undone. Type <strong>DELETE</strong> to confirm.
          </p>
          <div className="flex flex-wrap gap-3">
            <input
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder="Type DELETE"
              className="input-cupid max-w-xs"
            />
            <button
              type="button"
              disabled={deleteConfirm !== "DELETE"}
              onClick={deleteAccount}
              className="rounded-full bg-rose-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-40"
            >
              Permanently Delete Account
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
