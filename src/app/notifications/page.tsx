"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  Eye,
  Heart,
  MessageCircle,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { formatRelativeTime } from "@/lib/utils";

interface NotifItem {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
  actor?: {
    id: string;
    profile?: { fullName: string; avatarUrl: string | null } | null;
  } | null;
}

export default function NotificationsPage() {
  const { user, refreshUser } = useAuth();
  const [items, setItems] = useState<NotifItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.notifications || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    refreshUser();
  }

  async function markOneRead(id: string) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    refreshUser();
  }

  const iconFor = (type: string) => {
    if (type === "MATCH") return <Heart className="h-4 w-4 fill-pink-400 text-pink-400" />;
    if (type === "LIKE" || type === "SUPER_LIKE")
      return <Sparkles className="h-4 w-4 text-violet-300" />;
    if (type === "MESSAGE") return <MessageCircle className="h-4 w-4 text-cyan-300" />;
    if (type === "PROFILE_VIEW") return <Eye className="h-4 w-4 text-purple-200" />;
    if (type === "SECURITY" || type === "MODERATION")
      return <ShieldAlert className="h-4 w-4 text-amber-300" />;
    return <Bell className="h-4 w-4 text-purple-200" />;
  };

  return (
    <AppShell>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Notifications
          </h1>
          <p className="mt-1 text-xs text-purple-200/70">
            Matches, likes, messages, profile visits, and security alerts.
          </p>
        </div>
        {items.some((n) => !n.isRead) && (
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-purple-100 hover:bg-white/10"
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex h-60 items-center justify-center">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-pink-400/30 border-t-pink-400" />
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <Bell className="mx-auto h-10 w-10 text-purple-300/60" />
          <p className="mt-3 text-sm text-purple-100/75">You&apos;re all caught up!</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.isRead && markOneRead(n.id)}
              className={`glass-panel rounded-2xl p-4 flex items-start gap-3.5 transition ${
                n.isRead ? "opacity-75" : "border-pink-400/30 bg-pink-500/[0.06]"
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10">
                {iconFor(n.type)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-white">{n.title}</p>
                  <span className="shrink-0 text-[11px] text-purple-200/55">
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-purple-100/75">{n.body}</p>
                {n.link && (
                  <Link
                    href={n.link}
                    className="mt-1.5 inline-block text-xs font-semibold text-pink-300 hover:text-pink-200"
                  >
                    View →
                  </Link>
                )}
              </div>
              {!n.isRead && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-pink-500" />}
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
