"use client";

import React, { useState } from "react";
import { Ban, Flag, X } from "lucide-react";
import { REPORT_REASONS } from "@/lib/constants";
import { useAuth } from "./AuthProvider";

interface SafetyActionModalProps {
  open: boolean;
  mode: "block" | "report";
  targetUserId: string;
  targetName: string;
  messageId?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export function SafetyActionModal({
  open,
  mode,
  targetUserId,
  targetName,
  messageId,
  onClose,
  onSuccess,
}: SafetyActionModalProps) {
  const { pushToast } = useAuth();
  const [reason, setReason] = useState<string>("HARASSMENT");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const endpoint = mode === "block" ? "/api/safety/block" : "/api/safety/report";
      const payload =
        mode === "block"
          ? { blockedUserId: targetUserId, reason: details || undefined }
          : { reportedUserId: targetUserId, messageId, reason, details };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");

      pushToast({
        title: mode === "block" ? "User Blocked" : "Report Submitted",
        body: data.message,
        variant: "success",
      });
      setDetails("");
      onSuccess?.();
      onClose();
    } catch (err) {
      pushToast({
        title: "Could not complete action",
        body: err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="glass-panel w-full max-w-md rounded-3xl p-6 relative">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-purple-200 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
              mode === "block" ? "bg-rose-500/20 text-rose-300" : "bg-amber-500/20 text-amber-300"
            }`}
          >
            {mode === "block" ? <Ban className="h-5 w-5" /> : <Flag className="h-5 w-5" />}
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              {mode === "block" ? `Block ${targetName}?` : `Report ${targetName}`}
            </h3>
            <p className="text-xs text-purple-200/70">
              {mode === "block"
                ? "They won't be able to see your profile, match, or message you."
                : "Reports are strictly confidential and reviewed by Trust & Safety."}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "report" && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-purple-200">
                Reason for report
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="input-cupid"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r.value} value={r.value} className="bg-[#120822]">
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-purple-200">
              {mode === "block" ? "Optional private note" : "Additional details (optional)"}
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={
                mode === "block"
                  ? "Only visible to you"
                  : "Share anything helpful for our moderators…"
              }
              className="input-cupid resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-purple-100 hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-rose-600 px-5 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-60"
            >
              {submitting ? "Submitting…" : mode === "block" ? "Confirm Block" : "Submit Report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
