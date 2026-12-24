"use client";

import React, { useEffect, useState } from "react";
import { Ban, EyeOff, Lock, Save } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { DEFAULT_VISIBILITY } from "@/lib/constants";

interface BlockedUser {
  id: string;
  blockedUserId: string;
  fullName: string;
  avatarUrl: string | null;
  university: string | null;
}

const VIS_LABELS: Array<{ key: keyof typeof DEFAULT_VISIBILITY; label: string; desc: string }> = [
  { key: "showAge", label: "Show my age", desc: "Display your numeric age on cards" },
  { key: "showUniversity", label: "Show university & year", desc: "Visible to campus matches" },
  { key: "showDepartment", label: "Show course & department", desc: "Helps find study partners" },
  { key: "showLocation", label: "Show city / area", desc: "Never shares exact GPS coordinates" },
  { key: "showMusic", label: "Show music preferences", desc: "Displayed in profile taste section" },
  { key: "showMovies", label: "Show movie preferences", desc: "Displayed in profile taste section" },
  { key: "showSports", label: "Show sports preferences", desc: "Displayed in profile taste section" },
  { key: "showOnlineStatus", label: "Show online indicator", desc: "Green dot when active" },
  { key: "showLastActive", label: "Show last active time", desc: "Relative timestamp only" },
  { key: "showCompatibility", label: "Show compatibility score", desc: "Profile overlap estimate" },
];

export default function PrivacyPage() {
  const { user, refreshUser, pushToast } = useAuth();
  const [discoverable, setDiscoverable] = useState(true);
  const [visibility, setVisibility] = useState<Record<string, boolean>>({ ...DEFAULT_VISIBILITY });
  const [blocked, setBlocked] = useState<BlockedUser[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.profile) {
      setDiscoverable(user.profile.discoverable);
      setVisibility({ ...DEFAULT_VISIBILITY, ...user.profile.visibilitySettings });
    }
    fetch("/api/safety/block")
      .then((r) => (r.ok ? r.json() : { blocks: [] }))
      .then((d) => setBlocked(d.blocks || []))
      .catch(() => {});
  }, [user]);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ discoverable, visibilitySettings: visibility }),
      });
      if (res.ok) {
        await refreshUser();
        pushToast({ title: "Privacy updated", body: "Visibility controls saved.", variant: "success" });
      }
    } finally {
      setSaving(false);
    }
  }

  async function unblock(userId: string) {
    const res = await fetch(`/api/safety/block?userId=${userId}`, { method: "DELETE" });
    if (res.ok) {
      setBlocked((prev) => prev.filter((b) => b.blockedUserId !== userId));
      pushToast({ title: "Unblocked", body: "User removed from your block list.", variant: "info" });
    }
  }

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
          Privacy <span className="cupid-gradient-text">Controls</span>
        </h1>
        <p className="mt-1 text-xs text-purple-200/70">
          Choose exactly what stays public and who can discover you.
        </p>
      </div>

      <div className="space-y-6">
        {/* Discovery opt-out */}
        <div className="glass-panel rounded-3xl p-6 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-200">
              <EyeOff className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Show me in Discovery
              </h2>
              <p className="text-xs text-purple-200/70">
                Turn off to take a break—your existing matches and chats stay intact.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={discoverable}
            onChange={(e) => setDiscoverable(e.target.checked)}
            className="h-5 w-5 accent-pink-500 cursor-pointer"
          />
        </div>

        {/* Field visibility toggles */}
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-pink-300" />
            <h2 className="font-display text-lg font-bold text-white">Public Field Visibility</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {VIS_LABELS.map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-white">{item.label}</p>
                  <p className="text-[11px] text-purple-200/60">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={visibility[item.key] ?? true}
                  onChange={(e) =>
                    setVisibility({ ...visibility, [item.key]: e.target.checked })
                  }
                  className="h-4 w-4 accent-pink-500 shrink-0"
                />
              </label>
            ))}
          </div>
          <div className="pt-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-cupid inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold disabled:opacity-60"
            >
              <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save Privacy Settings"}
            </button>
          </div>
        </div>

        {/* Blocked Users */}
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Ban className="h-5 w-5 text-rose-300" />
            <h2 className="font-display text-lg font-bold text-white">Blocked Users</h2>
          </div>
          {blocked.length === 0 ? (
            <p className="text-xs text-purple-200/70">You haven&apos;t blocked anyone.</p>
          ) : (
            <div className="space-y-2.5">
              {blocked.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-2xl bg-white/[0.04] p-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={b.avatarUrl || "/demo-avatars/admin.svg"}
                      alt=""
                      className="h-10 w-10 rounded-xl object-cover"
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">{b.fullName}</p>
                      <p className="text-[11px] text-purple-200/60">{b.university}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => unblock(b.blockedUserId)}
                    className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-purple-100 hover:bg-white/10"
                  >
                    Unblock
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
