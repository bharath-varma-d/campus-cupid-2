"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BadgeCheck, XCircle } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

function VerifyEmailContent() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("Verifying your email address…");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Verification failed");
        setStatus("ok");
        setMessage(data.message);
      })
      .catch((err) => {
        setStatus("error");
        setMessage(err instanceof Error ? err.message : "Could not verify email.");
      });
  }, [token]);

  return (
    <div className="glass-panel rounded-3xl p-8 text-center space-y-4">
      {status === "loading" && (
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-pink-400/30 border-t-pink-400" />
      )}
      {status === "ok" && <BadgeCheck className="mx-auto h-14 w-14 text-emerald-400" />}
      {status === "error" && <XCircle className="mx-auto h-14 w-14 text-rose-400" />}
      <h1 className="font-display text-2xl font-extrabold text-white">
        {status === "ok" ? "Verified!" : status === "error" ? "Link Invalid" : "Verifying…"}
      </h1>
      <p className="text-sm text-purple-100/80">{message}</p>
      <div className="pt-2 flex justify-center gap-3">
        <Link href="/discover" className="btn-cupid rounded-full px-6 py-2.5 text-sm font-bold">
          Open Campus Cupid
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <BrandLogo href="/" size="lg" />
        </div>
        <Suspense fallback={<div className="glass-panel rounded-3xl p-8 text-center text-sm">Loading…</div>}>
          <VerifyEmailContent />
        </Suspense>
      </div>
    </div>
  );
}
