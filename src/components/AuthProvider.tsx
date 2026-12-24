"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import Link from "next/link";
import { Heart, Sparkles, X } from "lucide-react";

export interface CurrentUser {
  id: string;
  email: string;
  role: string;
  emailVerified: boolean;
  campusVerified: boolean;
  isOnline: boolean;
  unreadNotifications: number;
  unreadMessages: number;
  profile: {
    fullName: string;
    age: number;
    avatarUrl: string | null;
    gender: string;
    pronouns: string | null;
    university: string;
    course: string;
    department: string;
    yearOfStudy: string;
    location: string;
    city: string;
    bio: string;
    hobbies: string[];
    favouriteMusic: string[];
    favouriteMovies: string[];
    favouriteSports: string[];
    personalityTraits: string[];
    lifestyle: Record<string, string>;
    relationshipIntention: string;
    friendshipPreference: string;
    datingEnabled: boolean;
    friendshipEnabled: boolean;
    activeMode: "DATING" | "FRIENDSHIP";
    isOnboarded: boolean;
    discoverable: boolean;
    promptQuestion: string | null;
    promptAnswer: string | null;
    visibilitySettings: Record<string, boolean>;
  };
  preferences: {
    minAge: number;
    maxAge: number;
    maxDistanceKm: number;
    preferredGenders: string[];
    sameUniversityOnly: boolean;
    personalityFocus: string;
    emailNotifications: boolean;
    matchAlerts: boolean;
    messageAlerts: boolean;
    likeAlerts: boolean;
    securityAlerts: boolean;
    showReadReceipts: boolean;
  } | null;
  photos: Array<{
    id: string;
    url: string;
    caption: string | null;
    isPrimary: boolean;
    sortOrder: number;
    moderationStatus: string;
  }>;
  interests: Array<{ id: string; name: string; slug: string; category: string; icon: string }>;
}

interface ToastMessage {
  id: string;
  title: string;
  body: string;
  link?: string;
  variant?: "match" | "info" | "success" | "error";
}

interface AuthContextValue {
  user: CurrentUser | null;
  loading: boolean;
  socket: Socket | null;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5200);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
    if (socket) {
      socket.disconnect();
      setSocket(null);
    }
  }, [socket]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (!user?.id) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const s = io({
      path: "/api/socket",
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
    });

    s.on("notification:new", (payload: { title: string; body: string; link?: string; type?: string }) => {
      setUser((prev) =>
        prev
          ? {
              ...prev,
              unreadNotifications: prev.unreadNotifications + 1,
              unreadMessages:
                payload.type === "MESSAGE" ? prev.unreadMessages + 1 : prev.unreadMessages,
            }
          : prev
      );
      pushToast({
        title: payload.title,
        body: payload.body,
        link: payload.link,
        variant: payload.type === "MATCH" ? "match" : "info",
      });
    });

    s.on(
      "match:new",
      (payload: { partnerName: string; mode: string; conversationId: string }) => {
        pushToast({
          title: `It's a Match with ${payload.partnerName}!`,
          body: `Start chatting in ${payload.mode === "DATING" ? "Dating Mode" : "Friendship Mode"}`,
          link: `/chat/${payload.conversationId}`,
          variant: "match",
        });
      }
    );

    setSocket(s);

    return () => {
      s.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, pushToast]);

  return (
    <AuthContext.Provider value={{ user, loading, socket, refreshUser, logout, pushToast }}>
      {children}

      {/* Floating glass toast stack */}
      <div className="fixed top-5 right-5 z-[100] flex w-[340px] max-w-[calc(100vw-2rem)] flex-col gap-2.5 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto glass-panel flex items-start gap-3 rounded-2xl p-3.5 border border-purple-300/25 shadow-2xl"
          >
            <div
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                t.variant === "match"
                  ? "bg-gradient-to-br from-pink-500 to-violet-600 text-white"
                  : t.variant === "error"
                    ? "bg-rose-500/20 text-rose-300"
                    : t.variant === "success"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-purple-500/20 text-purple-200"
              }`}
            >
              {t.variant === "match" ? (
                <Heart className="h-4 w-4 fill-white" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{t.title}</p>
              <p className="mt-0.5 text-xs text-purple-100/75 line-clamp-2">{t.body}</p>
              {t.link && (
                <Link
                  href={t.link}
                  onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                  className="mt-1.5 inline-block text-xs font-semibold text-pink-300 hover:text-pink-200"
                >
                  Open →
                </Link>
              )}
            </div>
            <button
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="text-purple-200/60 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
