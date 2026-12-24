"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  BadgeCheck,
  Ban,
  CheckCircle2,
  Flag,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Search,
  ShieldAlert,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { formatRelativeTime } from "@/lib/utils";

interface OverviewData {
  metrics: {
    totalUsers: number;
    activeUsers24h: number;
    newUsers7d: number;
    suspendedUsers: number;
    verifiedUsers: number;
    totalMatches: number;
    datingMatches: number;
    friendshipMatches: number;
    totalMessages: number;
    totalLikes: number;
    openReports: number;
    pendingPhotos: number;
    datingOptIn: number;
    friendshipOptIn: number;
  };
  universityBreakdown: Array<{ university: string; count: number }>;
  recentAuditLogs: Array<{
    id: string;
    action: string;
    targetType: string;
    createdAt: string;
    actor?: { email: string; profile?: { fullName: string } | null } | null;
  }>;
}

interface AdminUser {
  id: string;
  email: string;
  role: string;
  status: string;
  suspendedReason: string | null;
  campusVerified: boolean;
  isOnline: boolean;
  isDemo: boolean;
  createdAt: string;
  profile?: { fullName: string; university: string; avatarUrl: string | null; age: number } | null;
  _count: { reportsReceived: number; sentMessages: number };
}

interface AdminReport {
  id: string;
  reason: string;
  details: string;
  status: string;
  adminNotes: string | null;
  createdAt: string;
  reporter: { email: string; profile?: { fullName: string } | null };
  reportedUser: {
    id: string;
    email: string;
    status: string;
    profile?: { fullName: string; university: string; avatarUrl: string | null } | null;
  };
}

interface AdminPhoto {
  id: string;
  url: string;
  caption: string | null;
  moderationStatus: string;
  user: { id: string; email: string; profile?: { fullName: string; university: string } | null };
}

export default function AdminDashboardPage() {
  const { user, pushToast } = useAuth();
  const [tab, setTab] = useState<"overview" | "users" | "reports" | "photos">("overview");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [photos, setPhotos] = useState<AdminPhoto[]>([]);
  const [userQuery, setUserQuery] = useState("");
  const [forbidden, setForbidden] = useState(false);

  const loadAll = useCallback(async () => {
    const [ovRes, uRes, rRes, pRes] = await Promise.all([
      fetch("/api/admin/overview", { cache: "no-store" }),
      fetch(`/api/admin/users${userQuery ? `?q=${encodeURIComponent(userQuery)}` : ""}`, {
        cache: "no-store",
      }),
      fetch("/api/admin/reports", { cache: "no-store" }),
      fetch("/api/admin/photos", { cache: "no-store" }),
    ]);
    if (ovRes.status === 403) {
      setForbidden(true);
      return;
    }
    if (ovRes.ok) setOverview(await ovRes.json());
    if (uRes.ok) setUsers((await uRes.json()).users || []);
    if (rRes.ok) setReports((await rRes.json()).reports || []);
    if (pRes.ok) setPhotos((await pRes.json()).photos || []);
  }, [userQuery]);

  useEffect(() => {
    if (user) loadAll();
  }, [user, loadAll]);

  async function userAction(userId: string, action: string) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action }),
    });
    if (res.ok) {
      pushToast({ title: "Action applied", body: `Updated user (${action}).`, variant: "success" });
      loadAll();
    } else {
      const d = await res.json();
      pushToast({ title: "Failed", body: d.error, variant: "error" });
    }
  }

  async function resolveReport(reportId: string, status: string, suspendUser = false) {
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, status, suspendUser, adminNotes: `Reviewed via Admin Console (${status})` }),
    });
    if (res.ok) {
      pushToast({
        title: `Report ${status.toLowerCase()}`,
        body: suspendUser ? "User has been suspended and signed out." : "Queue updated.",
        variant: "success",
      });
      loadAll();
    }
  }

  async function moderatePhoto(photoId: string, decision: "APPROVED" | "REJECTED") {
    const res = await fetch("/api/admin/photos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photoId, decision }),
    });
    if (res.ok) {
      pushToast({ title: `Photo ${decision.toLowerCase()}`, body: "User notified.", variant: "success" });
      loadAll();
    }
  }

  if (forbidden || (user && user.role !== "ADMIN" && user.role !== "MODERATOR")) {
    return (
      <AppShell>
        <div className="glass-panel rounded-3xl p-12 text-center max-w-md mx-auto">
          <ShieldAlert className="mx-auto h-12 w-12 text-rose-400" />
          <h1 className="mt-4 font-display text-2xl font-bold text-white">Restricted Area</h1>
          <p className="mt-2 text-sm text-purple-100/70">
            This dashboard is restricted to authorized Campus Cupid administrators.
          </p>
        </div>
      </AppShell>
    );
  }

  const m = overview?.metrics;
  const maxUniCount = Math.max(1, ...(overview?.universityBreakdown.map((u) => u.count) ?? [1]));

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
            <ShieldAlert className="h-3 w-3" /> Administrator Console
          </span>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-white">
            Trust, Safety & <span className="cupid-gradient-text">Analytics</span>
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-full bg-white/5 p-1 border border-white/10">
          {(["overview", "users", "reports", "photos"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                tab === t ? "bg-pink-500 text-white" : "text-purple-200/70 hover:text-white"
              }`}
            >
              {t}
              {t === "reports" && m?.openReports ? ` (${m.openReports})` : ""}
              {t === "photos" && m?.pendingPhotos ? ` (${m.pendingPhotos})` : ""}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Tab */}
      {tab === "overview" && m && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Total Users", value: m.totalUsers, sub: `+${m.newUsers7d} this week`, icon: Users, color: "text-violet-300" },
              { label: "Active (24h)", value: m.activeUsers24h, sub: `${m.verifiedUsers} campus verified`, icon: Activity, color: "text-emerald-300" },
              { label: "Active Matches", value: m.totalMatches, sub: `${m.datingMatches} Dating · ${m.friendshipMatches} Friends`, icon: Heart, color: "text-pink-300" },
              { label: "Messages Sent", value: m.totalMessages, sub: `${m.totalLikes} total likes`, icon: MessageCircle, color: "text-cyan-300" },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.label} className="glass-panel rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-purple-200/75">{card.label}</span>
                    <Icon className={`h-5 w-5 ${card.color}`} />
                  </div>
                  <p className="mt-2 font-display text-3xl font-extrabold text-white">{card.value}</p>
                  <p className="mt-1 text-[11px] text-purple-200/60">{card.sub}</p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Campus Distribution Chart */}
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-white">Users by University</h2>
              <div className="space-y-3">
                {overview?.universityBreakdown.map((u) => (
                  <div key={u.university}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-purple-100 truncate pr-2">{u.university}</span>
                      <span className="font-bold text-pink-300">{u.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-pink-500 to-violet-500"
                        style={{ width: `${Math.round((u.count / maxUniCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs">
                <div className="rounded-2xl bg-pink-500/10 p-3">
                  <p className="text-pink-200">Dating Mode Opt-in</p>
                  <p className="font-display text-xl font-extrabold text-white">{m.datingOptIn}</p>
                </div>
                <div className="rounded-2xl bg-cyan-500/10 p-3">
                  <p className="text-cyan-200">Friendship Mode Opt-in</p>
                  <p className="font-display text-xl font-extrabold text-white">{m.friendshipOptIn}</p>
                </div>
              </div>
            </div>

            {/* Moderation & Audit Logs */}
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">Moderation Queue</h2>
                <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-200">
                  {m.openReports} open · {m.pendingPhotos} photos
                </span>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {overview?.recentAuditLogs.length === 0 ? (
                  <p className="text-xs text-purple-200/60">No admin actions recorded yet.</p>
                ) : (
                  overview?.recentAuditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-pink-200">{log.action}</span>
                        <span className="text-purple-200/65"> · {log.actor?.email || "system"}</span>
                      </div>
                      <span className="text-[10px] text-purple-200/50">
                        {formatRelativeTime(log.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {tab === "users" && (
        <div className="glass-panel rounded-3xl p-5 space-y-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-purple-300/60" />
            <input
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              placeholder="Search name, email, or university…"
              className="input-cupid pl-10"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-purple-200/70">
                <tr>
                  <th className="py-2.5 pr-4">User</th>
                  <th className="py-2.5 pr-4">University</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Reports</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={u.profile?.avatarUrl || "/demo-avatars/admin.svg"}
                          alt=""
                          className="h-8 w-8 rounded-lg object-cover"
                        />
                        <div>
                          <p className="font-semibold text-white flex items-center gap-1">
                            {u.profile?.fullName || "Unnamed"}
                            {u.campusVerified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-400" />}
                            {u.isDemo && (
                              <span className="rounded bg-white/10 px-1 text-[9px] text-purple-200">
                                DEMO
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-purple-200/60">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-purple-100/80">{u.profile?.university}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          u.status === "ACTIVE"
                            ? "bg-emerald-500/20 text-emerald-200"
                            : "bg-rose-500/20 text-rose-200"
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-purple-100">{u._count.reportsReceived}</td>
                    <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                      {!u.campusVerified ? (
                        <button
                          onClick={() => userAction(u.id, "VERIFY_CAMPUS")}
                          className="rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30"
                        >
                          Verify
                        </button>
                      ) : (
                        <button
                          onClick={() => userAction(u.id, "REVOKE_VERIFY")}
                          className="rounded-full bg-white/10 px-3 py-1 text-[11px] text-purple-200 hover:bg-white/20"
                        >
                          Unverify
                        </button>
                      )}
                      {u.role !== "ADMIN" &&
                        (u.status === "ACTIVE" ? (
                          <button
                            onClick={() => userAction(u.id, "SUSPEND")}
                            className="rounded-full bg-rose-500/20 px-3 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/35"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            onClick={() => userAction(u.id, "UNSUSPEND")}
                            className="rounded-full bg-cyan-500/20 px-3 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/35"
                          >
                            Reinstate
                          </button>
                        ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reports Tab */}
      {tab === "reports" && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center">
              <Flag className="mx-auto h-10 w-10 text-emerald-300/70" />
              <p className="mt-2 text-sm text-purple-100/80">No reports in the queue.</p>
            </div>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="glass-panel rounded-3xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-amber-500/20 px-3 py-0.5 text-[11px] font-bold text-amber-200">
                      {r.reason.replace(/_/g, " ")}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        r.status === "OPEN"
                          ? "bg-rose-500/20 text-rose-200"
                          : "bg-emerald-500/20 text-emerald-200"
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <span className="text-[11px] text-purple-200/55">
                    {formatRelativeTime(r.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-purple-100/85">
                  <strong>{r.reporter.profile?.fullName || r.reporter.email}</strong> reported{" "}
                  <strong className="text-pink-200">
                    {r.reportedUser.profile?.fullName || r.reportedUser.email}
                  </strong>
                </p>
                {r.details && (
                  <p className="rounded-xl bg-black/30 p-3 text-xs text-purple-100/80">
                    {r.details}
                  </p>
                )}
                {r.status === "OPEN" && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() => resolveReport(r.id, "DISMISSED", false)}
                      className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-purple-100 hover:bg-white/10"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Dismiss
                    </button>
                    <button
                      onClick={() => resolveReport(r.id, "RESOLVED", false)}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Resolve (Warn)
                    </button>
                    <button
                      onClick={() => resolveReport(r.id, "RESOLVED", true)}
                      className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
                    >
                      <Ban className="h-3.5 w-3.5" /> Resolve & Suspend
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Photo Moderation Tab */}
      {tab === "photos" && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {photos.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center sm:col-span-2 lg:col-span-3">
              <ImageIcon className="mx-auto h-10 w-10 text-emerald-300/70" />
              <p className="mt-2 text-sm text-purple-100/80">All photos are reviewed!</p>
            </div>
          ) : (
            photos.map((ph) => (
              <div key={ph.id} className="glass-panel overflow-hidden rounded-3xl">
                <img src={ph.url} alt="" className="h-56 w-full object-cover" />
                <div className="p-4 space-y-2.5">
                  <p className="text-sm font-bold text-white">
                    {ph.user.profile?.fullName || ph.user.email}
                  </p>
                  <p className="text-[11px] text-purple-200/70">{ph.user.profile?.university}</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => moderatePhoto(ph.id, "APPROVED")}
                      className="flex-1 rounded-full bg-emerald-500/20 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/35"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => moderatePhoto(ph.id, "REJECTED")}
                      className="flex-1 rounded-full bg-rose-500/20 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/35"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </AppShell>
  );
}
