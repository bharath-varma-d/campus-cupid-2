"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, FlaskConical } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/components/AuthProvider";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser, pushToast } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const showDevDemo = process.env.NODE_ENV !== "production";

  async function submitLogin(loginEmail: string, loginPassword: string) {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
        return;
      }
      await refreshUser();
      pushToast({
        title: `Welcome back, ${data.user.fullName?.split(" ")[0] || "friend"}!`,
        body: "Ready to find your connection?",
        variant: "success",
      });
      if (data.user.role === "ADMIN") {
        router.push("/admin");
      } else if (!data.user.isOnboarded) {
        router.push("/onboarding");
      } else {
        router.push("/discover");
      }
    } catch {
      setError("Network error while signing in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <BrandLogo href="/" size="lg" showTagline />
        </div>

        <div className="glass-panel rounded-3xl p-7 sm:p-8">
          <h1 className="font-display text-2xl font-extrabold text-white">Welcome back</h1>
          <p className="mt-1.5 text-sm text-purple-100/70">
            Sign in to continue your campus connections.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitLogin(email, password);
            }}
            className="mt-6 space-y-4"
          >
            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-purple-200">
                Email
              </label>
              <input
                id="login-email"
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="input-cupid"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-semibold text-purple-200">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-pink-300 hover:text-pink-200"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  required
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-cupid pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-200/60 hover:text-white"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-cupid flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold disabled:opacity-60"
            >
              {submitting ? "Signing in…" : "Sign In"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {showDevDemo && (
            <div className="mt-6 rounded-2xl border border-violet-400/20 bg-violet-500/10 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-purple-200">
                <FlaskConical className="h-3.5 w-3.5 text-pink-300" />
                Development Demo Accounts
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => submitLogin("maya@campuscupid.edu", "CupidDemo!2026")}
                  className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-[11px] font-semibold text-white hover:bg-white/10"
                >
                  Maya (Student)
                </button>
                <button
                  type="button"
                  onClick={() => submitLogin("admin@campuscupid.edu", "AdminCupid!2026")}
                  className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-2.5 py-2 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20"
                >
                  Admin Console
                </button>
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-sm text-purple-100/70">
            New to Campus Cupid?{" "}
            <Link href="/register" className="font-semibold text-pink-300 hover:text-pink-200">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
