"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Compass,
  Heart,
  Lock,
  LogOut,
  MessageCircle,
  Settings,
  Shield,
  ShieldAlert,
  Sparkles,
  User as UserIcon,
  Users,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useAuth } from "./AuthProvider";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: React.ReactNode;
  activeMode?: "DATING" | "FRIENDSHIP";
}

export function AppShell({ children, activeMode }: AppShellProps) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  React.useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-2 border-pink-500/30 border-t-pink-400" />
          <p className="text-sm text-purple-200/75">Loading Campus Cupid…</p>
        </div>
      </div>
    );
  }

  const isAdmin = user.role === "ADMIN" || user.role === "MODERATOR";

  const navItems = [
    { href: "/discover", label: "Discover", icon: Compass, match: pathname === "/discover" },
    {
      href: "/discover/dating",
      label: "Dating",
      icon: Heart,
      match: pathname === "/discover/dating",
      accent: "text-pink-400",
    },
    {
      href: "/discover/friendship",
      label: "Friendship",
      icon: Users,
      match: pathname === "/discover/friendship",
      accent: "text-cyan-300",
    },
    { href: "/likes", label: "Likes", icon: Sparkles, match: pathname.startsWith("/likes") },
    { href: "/matches", label: "Matches", icon: Heart, match: pathname.startsWith("/matches") },
    {
      href: "/chat",
      label: "Messages",
      icon: MessageCircle,
      match: pathname.startsWith("/chat"),
      badge: user.unreadMessages,
    },
    {
      href: "/notifications",
      label: "Alerts",
      icon: Bell,
      match: pathname.startsWith("/notifications"),
      badge: user.unreadNotifications,
    },
    {
      href: "/profile/edit",
      label: "My Profile",
      icon: UserIcon,
      match: pathname === "/profile/edit" || pathname === `/profile/${user.id}`,
    },
    { href: "/privacy", label: "Privacy", icon: Lock, match: pathname === "/privacy" },
    { href: "/safety", label: "Safety", icon: Shield, match: pathname === "/safety" },
    { href: "/settings", label: "Settings", icon: Settings, match: pathname === "/settings" },
  ];

  if (isAdmin) {
    navItems.push({
      href: "/admin",
      label: "Admin Panel",
      icon: ShieldAlert,
      match: pathname.startsWith("/admin"),
      accent: "text-amber-300",
    });
  }

  const mobileNav = [
    { href: "/discover", label: "Discover", icon: Compass },
    { href: "/likes", label: "Likes", icon: Sparkles },
    { href: "/matches", label: "Matches", icon: Heart },
    { href: "/chat", label: "Chat", icon: MessageCircle, badge: user.unreadMessages },
    { href: "/profile/edit", label: "Profile", icon: UserIcon },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:fixed lg:inset-y-0 border-r border-purple-200/10 bg-[#0c0618]/80 backdrop-blur-2xl z-30">
        <div className="px-5 py-6">
          <BrandLogo href="/discover" size="sm" showTagline />
        </div>

        {/* Mode quick switch */}
        <div className="px-4 mb-4">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white/5 p-1 border border-white/10">
            <Link
              href="/discover/dating"
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition",
                activeMode === "DATING" || pathname === "/discover/dating"
                  ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-lg"
                  : "text-purple-200/70 hover:text-white"
              )}
            >
              <Heart className="h-3.5 w-3.5" />
              Dating
            </Link>
            <Link
              href="/discover/friendship"
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition",
                activeMode === "FRIENDSHIP" || pathname === "/discover/friendship"
                  ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-lg"
                  : "text-purple-200/70 hover:text-white"
              )}
            >
              <Users className="h-3.5 w-3.5" />
              Friends
            </Link>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                  item.match
                    ? "bg-gradient-to-r from-pink-500/20 to-violet-500/20 text-white border border-pink-400/25 shadow-sm"
                    : "text-purple-100/70 hover:bg-white/5 hover:text-white"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "h-4 w-4",
                      item.match ? "text-pink-300" : item.accent ?? "text-purple-300/70"
                    )}
                  />
                  {item.label}
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-pink-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* User footer card */}
        <div className="p-3 border-t border-white/10">
          <div className="flex items-center gap-3 rounded-2xl bg-white/[0.04] p-2.5">
            <img
              src={user.profile.avatarUrl || "/demo-avatars/admin.svg"}
              alt={user.profile.fullName}
              className="h-10 w-10 rounded-xl object-cover ring-1 ring-pink-400/30"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user.profile.fullName}</p>
              <p className="truncate text-[11px] text-purple-200/65">{user.profile.university}</p>
            </div>
            <button
              onClick={async () => {
                await logout();
                router.push("/");
              }}
              className="rounded-lg p-2 text-purple-200/70 hover:bg-white/10 hover:text-rose-300 transition"
              title="Log out"
              aria-label="Log out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#0b0616]/85 px-4 py-3 backdrop-blur-xl lg:hidden">
        <BrandLogo href="/discover" size="sm" />
        <div className="flex items-center gap-2">
          <Link
            href="/notifications"
            className="relative rounded-xl bg-white/5 p-2 text-purple-100 hover:bg-white/10"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {user.unreadNotifications > 0 && (
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-pink-500 ring-2 ring-[#0b0616]" />
            )}
          </Link>
          <Link
            href="/settings"
            className="rounded-xl bg-white/5 p-2 text-purple-100 hover:bg-white/10"
            aria-label="Settings"
          >
            <Settings className="h-4 w-4" />
          </Link>
          <button
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="rounded-xl bg-white/5 p-2 text-purple-100 hover:bg-rose-500/20 hover:text-rose-300"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
          {isAdmin && (
            <Link
              href="/admin"
              className="rounded-xl bg-amber-500/15 p-2 text-amber-300"
              aria-label="Admin"
            >
              <ShieldAlert className="h-4 w-4" />
            </Link>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10">
        {!user.emailVerified && (
          <div className="bg-gradient-to-r from-violet-900/60 via-fuchsia-900/60 to-violet-900/60 border-b border-pink-400/20 px-4 py-2 text-center text-xs text-purple-100">
            Verify your email address to unlock your verified student badge and full trust features.{" "}
            <Link href="/settings" className="font-semibold text-pink-300 underline ml-1">
              Verify now
            </Link>
          </div>
        )}
        <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8">{children}</div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-white/10 bg-[#0b0616]/92 px-2 py-2 backdrop-blur-2xl lg:hidden">
        {mobileNav.map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-medium transition",
                active ? "text-pink-300" : "text-purple-200/60"
              )}
            >
              <Icon className={cn("h-5 w-5", active && "text-pink-400")} />
              <span>{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="absolute right-1.5 top-0.5 h-4 min-w-[16px] rounded-full bg-pink-500 px-1 text-[9px] font-bold leading-4 text-white text-center">
                  {item.badge > 9 ? "9+" : item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
