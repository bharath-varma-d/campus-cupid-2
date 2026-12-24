"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/components/AuthProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser, pushToast } = useAuth();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    university: "",
    dateOfBirth: "",
    password: "",
    agreeToGuidelines: false,
  });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devVerifyLink, setDevVerifyLink] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed. Check your details.");
        return;
      }
      await refreshUser();
      pushToast({
        title: "Welcome to Campus Cupid!",
        body: "Let's finish setting up your profile.",
        variant: "success",
      });
      if (data.devVerificationUrl) {
        setDevVerifyLink(data.devVerificationUrl);
      } else {
        router.push("/onboarding");
      }
    } catch {
      setError("Network error while creating account. Please try again.");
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
          <h1 className="font-display text-2xl font-extrabold text-white">Create your account</h1>
          <p className="mt-1.5 text-sm text-purple-100/70">
            Strictly for university students and adults aged 18+.
          </p>

          {devVerifyLink ? (
            <div className="mt-6 space-y-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
              <p className="text-sm font-semibold text-emerald-200">Account created!</p>
              <p className="text-xs text-purple-100/80">
                SMTP is not configured in this dev environment. Use this verification link (dev
                mode only) to verify your email, or continue straight to onboarding:
              </p>
              <a
                href={devVerifyLink}
                className="block truncate rounded-xl bg-black/35 px-3 py-2 text-xs text-pink-300 underline"
              >
                {devVerifyLink}
              </a>
              <button
                onClick={() => router.push("/onboarding")}
                className="btn-cupid w-full rounded-full py-2.5 text-sm font-bold"
              >
                Continue to Onboarding →
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="reg-fullname" className="mb-1.5 block text-xs font-semibold text-purple-200">
                  Full name
                </label>
                <input
                  id="reg-fullname"
                  required
                  type="text"
                  autoComplete="name"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Alex Rivera"
                  className="input-cupid"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold text-purple-200">
                  University or personal email
                </label>
                <input
                  id="reg-email"
                  required
                  type="email"
                  autoComplete="email"
                  aria-describedby="reg-email-hint"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@university.edu"
                  className="input-cupid"
                />
                <p id="reg-email-hint" className="mt-1 text-[11px] text-purple-200/55">
                  Using a .edu / .ac email earns a Campus Verified badge once confirmed.
                </p>
              </div>

              <div>
                <label htmlFor="reg-university" className="mb-1.5 block text-xs font-semibold text-purple-200">
                  University / College
                </label>
                <input
                  id="reg-university"
                  required
                  type="text"
                  value={form.university}
                  onChange={(e) => setForm({ ...form, university: e.target.value })}
                  placeholder="Horizon State University"
                  className="input-cupid"
                />
              </div>

              <div>
                <label htmlFor="reg-dob" className="mb-1.5 block text-xs font-semibold text-purple-200">
                  Date of birth (18+ required)
                </label>
                <input
                  id="reg-dob"
                  required
                  type="date"
                  autoComplete="bday"
                  value={form.dateOfBirth}
                  onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                  className="input-cupid"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="mb-1.5 block text-xs font-semibold text-purple-200">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    required
                    type={showPass ? "text" : "password"}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="8+ chars, upper, lower & number"
                    className="input-cupid pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-200/60 hover:text-white"
                    aria-label={showPass ? "Hide password" : "Show password"}
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl bg-white/[0.03] p-3 text-xs text-purple-100/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.agreeToGuidelines}
                  onChange={(e) => setForm({ ...form, agreeToGuidelines: e.target.checked })}
                  className="mt-0.5 h-4 w-4 accent-pink-500"
                />
                <span>
                  I confirm I am at least <strong>18 years old</strong> and agree to the{" "}
                  <Link href="/safety" className="text-pink-300 underline">
                    Community Guidelines
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" className="text-pink-300 underline">
                    Privacy Standards
                  </Link>
                  .
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="btn-cupid flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold disabled:opacity-60"
              >
                {submitting ? "Creating account…" : "Create Free Account"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-purple-200/60">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Passwords are salted & hashed with bcrypt. Sessions use HttpOnly cookies.
          </div>

          <p className="mt-5 text-center text-sm text-purple-100/70">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-pink-300 hover:text-pink-200">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
