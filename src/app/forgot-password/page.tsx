"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, MailCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not process request.");
        return;
      }
      setMessage(data.message);
      if (data.devResetUrl) setDevResetUrl(data.devResetUrl);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <BrandLogo href="/" size="lg" />
        </div>
        <div className="glass-panel rounded-3xl p-7 sm:p-8">
          <h1 className="font-display text-2xl font-extrabold text-white">Reset password</h1>
          <p className="mt-1.5 text-sm text-purple-100/70">
            Enter your email and we&apos;ll send a secure 1-hour reset link.
          </p>

          {message ? (
            <div className="mt-6 space-y-4 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4">
              <div className="flex items-center gap-2 text-emerald-200 font-semibold text-sm">
                <MailCheck className="h-5 w-5" />
                Check your inbox
              </div>
              <p className="text-xs text-purple-100/80">{message}</p>
              {devResetUrl && (
                <div className="rounded-xl bg-black/35 p-3">
                  <p className="text-[10px] font-bold uppercase text-amber-300 mb-1">
                    Dev Mode Reset Link (no SMTP configured)
                  </p>
                  <a href={devResetUrl} className="text-xs text-pink-300 underline break-all">
                    {devResetUrl}
                  </a>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                  {error}
                </div>
              )}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-purple-200">
                  Email address
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="input-cupid"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="btn-cupid w-full rounded-full py-3.5 text-sm font-bold disabled:opacity-60"
              >
                {submitting ? "Sending link…" : "Send Reset Link"}
              </button>
            </form>
          )}

          <Link
            href="/login"
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-purple-200/80 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
