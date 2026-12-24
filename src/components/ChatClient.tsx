"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  Check,
  CheckCheck,
  Flag,
  MessageCircle,
  Send,
  Smile,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { SafetyActionModal } from "@/components/SafetyActionModal";
import { EMOJI_QUICK_LIST } from "@/lib/constants";
import { formatMessageTime, formatRelativeTime } from "@/lib/utils";
import type { PublicProfileDTO } from "@/lib/profile-helper";

interface ConversationSummary {
  id: string;
  matchId: string;
  mode: "DATING" | "FRIENDSHIP";
  compatibilityScore: number;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  unreadCount: number;
  partner: PublicProfileDTO;
}

interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  messageType: string;
  readAt: string | null;
  deletedForAll: boolean;
  createdAt: string;
}

const ICEBREAKERS = [
  "What's your go-to coffee order on campus? ☕",
  "Any playlist or movie recs this week? 🎵",
  "Best hidden food spot near your department?",
];

export function ChatClient({ activeConversationId }: { activeConversationId?: string }) {
  const { user, socket, pushToast, refreshUser } = useAuth();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConv, setActiveConv] = useState<{
    id: string;
    mode: string;
    compatibilityScore: number;
    partner: PublicProfileDTO | null;
  } | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [sending, setSending] = useState(false);
  const [safetyModal, setSafetyModal] = useState<"block" | "report" | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await fetch("/api/conversations", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setConversations(data.conversations || []);
      }
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadMessages = useCallback(
    async (convId: string) => {
      const res = await fetch(`/api/conversations/${convId}/messages`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setActiveConv(data.conversation);
        setMessages(data.messages || []);
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
        );
        refreshUser();
      }
    },
    [refreshUser]
  );

  useEffect(() => {
    if (user) loadConversations();
  }, [user, loadConversations]);

  useEffect(() => {
    if (user && activeConversationId) {
      loadMessages(activeConversationId);
    }
  }, [user, activeConversationId, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, partnerTyping]);

  // Real-time Socket.IO subscription
  useEffect(() => {
    if (!socket || !activeConversationId) return;

    socket.emit("conversation:join", activeConversationId);

    const onNewMessage = (msg: ChatMessage) => {
      if (msg.conversationId !== activeConversationId) return;
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      setConversations((prev) =>
        prev.map((c) =>
          c.id === msg.conversationId
            ? { ...c, lastMessageAt: msg.createdAt, lastMessagePreview: msg.content }
            : c
        )
      );
    };

    const onTyping = (p: { conversationId: string; userId: string; isTyping: boolean }) => {
      if (p.conversationId === activeConversationId && p.userId !== user?.id) {
        setPartnerTyping(p.isTyping);
      }
    };

    const onRead = (p: { conversationId: string; readerId: string; readAt: string }) => {
      if (p.conversationId === activeConversationId && p.readerId !== user?.id) {
        setMessages((prev) =>
          prev.map((m) =>
            m.senderId === user?.id && !m.readAt ? { ...m, readAt: p.readAt } : m
          )
        );
      }
    };

    const onDeleted = (p: { conversationId: string; messageId: string }) => {
      if (p.conversationId === activeConversationId) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === p.messageId ? { ...m, deletedForAll: true, content: "Message deleted" } : m
          )
        );
      }
    };

    const onPresence = (p: { userId: string; isOnline: boolean; lastActiveAt?: string }) => {
      setActiveConv((prev) =>
        prev?.partner?.userId === p.userId
          ? {
              ...prev,
              partner: {
                ...prev.partner,
                isOnline: p.isOnline,
                ...(p.lastActiveAt ? { lastActiveAt: p.lastActiveAt } : {}),
              },
            }
          : prev
      );
    };

    socket.on("message:new", onNewMessage);
    socket.on("typing:update", onTyping);
    socket.on("messages:read", onRead);
    socket.on("message:deleted", onDeleted);
    socket.on("presence:update", onPresence);

    return () => {
      socket.emit("conversation:leave", activeConversationId);
      socket.off("message:new", onNewMessage);
      socket.off("typing:update", onTyping);
      socket.off("messages:read", onRead);
      socket.off("message:deleted", onDeleted);
      socket.off("presence:update", onPresence);
    };
  }, [socket, activeConversationId, user?.id]);

  function handleTyping(val: string) {
    setDraft(val);
    if (!socket || !activeConversationId) return;
    socket.emit("typing:start", { conversationId: activeConversationId });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit("typing:stop", { conversationId: activeConversationId });
    }, 1500);
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || !activeConversationId) return;
    setSending(true);
    setDraft("");
    setShowEmoji(false);
    socket?.emit("typing:stop", { conversationId: activeConversationId });

    try {
      const res = await fetch(`/api/conversations/${activeConversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send message");
      setMessages((prev) =>
        prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message]
      );
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversationId
            ? {
                ...c,
                lastMessageAt: data.message.createdAt,
                lastMessagePreview: data.message.content,
              }
            : c
        )
      );
    } catch (err) {
      setDraft(trimmed);
      pushToast({
        title: "Message failed",
        body: err instanceof Error ? err.message : "Try again",
        variant: "error",
      });
    } finally {
      setSending(false);
    }
  }

  async function deleteMessage(messageId: string) {
    const res = await fetch(`/api/messages/${messageId}`, { method: "DELETE" });
    if (res.ok) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, deletedForAll: true, content: "Message deleted" } : m
        )
      );
    }
  }

  return (
    <AppShell>
      <div className="glass-panel rounded-3xl overflow-hidden grid md:grid-cols-12 min-h-[calc(100vh-11rem)] max-h-[calc(100vh-9rem)]">
        {/* Left Conversation Sidebar */}
        <div
          className={`md:col-span-4 border-r border-white/10 flex flex-col overflow-hidden ${
            activeConversationId ? "hidden md:flex" : "flex"
          }`}
        >
          <div className="p-4 border-b border-white/10">
            <h1 className="font-display text-xl font-extrabold text-white">Messages</h1>
            <p className="text-[11px] text-purple-200/65">Real-time matched conversations</p>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
            {loadingList ? (
              <div className="p-6 text-center text-xs text-purple-200/60">Loading chats…</div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center">
                <MessageCircle className="mx-auto h-9 w-9 text-purple-300/50" />
                <p className="mt-2 text-xs text-purple-200/70">
                  Match with someone to start chatting!
                </p>
              </div>
            ) : (
              conversations.map((c) => {
                const active = c.id === activeConversationId;
                return (
                  <Link
                    key={c.id}
                    href={`/chat/${c.id}`}
                    className={`flex items-center gap-3 p-3.5 transition ${
                      active ? "bg-pink-500/15 border-l-2 border-pink-400" : "hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={c.partner.avatarUrl || "/demo-avatars/maya.svg"}
                        alt={c.partner.fullName}
                        className="h-12 w-12 rounded-2xl object-cover"
                      />
                      {c.partner.isOnline && (
                        <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-[#120822]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-white">
                          {c.partner.fullName}
                        </p>
                        {c.lastMessageAt && (
                          <span className="shrink-0 text-[10px] text-purple-200/55">
                            {formatRelativeTime(c.lastMessageAt)}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-purple-200/70">
                          {c.lastMessagePreview ||
                            `${c.mode === "FRIENDSHIP" ? "Friendship" : "Dating"} match · say hi!`}
                        </p>
                        {c.unreadCount > 0 && (
                          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-pink-500 px-1.5 text-[10px] font-bold text-white">
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>

        {/* Right Active Chat Window */}
        <div
          className={`md:col-span-8 flex flex-col overflow-hidden ${
            activeConversationId ? "flex" : "hidden md:flex"
          }`}
        >
          {!activeConversationId || !activeConv?.partner ? (
            <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-pink-500/15 text-pink-300 border border-pink-400/25">
                <MessageCircle className="h-8 w-8" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-white">
                Pick a conversation
              </h2>
              <p className="mt-1.5 max-w-xs text-xs text-purple-200/70">
                Only mutually matched users can chat here. Messages update instantly with read
                receipts and typing indicators.
              </p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 bg-[#100720]/75">
                <div className="flex items-center gap-3 min-w-0">
                  <Link
                    href="/chat"
                    className="md:hidden rounded-lg p-1.5 text-purple-200 hover:bg-white/10"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                  <Link
                    href={`/profile/${activeConv.partner.userId}?mode=${activeConv.mode}`}
                    className="relative shrink-0"
                  >
                    <img
                      src={activeConv.partner.avatarUrl || "/demo-avatars/maya.svg"}
                      alt={activeConv.partner.fullName}
                      className="h-10 w-10 rounded-xl object-cover"
                    />
                    {activeConv.partner.isOnline && (
                      <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#100720]" />
                    )}
                  </Link>
                  <div className="min-w-0">
                    <Link
                      href={`/profile/${activeConv.partner.userId}?mode=${activeConv.mode}`}
                      className="flex items-center gap-1 text-sm font-bold text-white truncate hover:text-pink-200"
                    >
                      {activeConv.partner.fullName}
                      {activeConv.partner.campusVerified && (
                        <BadgeCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                      )}
                    </Link>
                    <p className="text-[11px] text-purple-200/65">
                      {partnerTyping
                        ? "typing…"
                        : activeConv.partner.isOnline
                          ? "Online"
                          : `${activeConv.mode === "FRIENDSHIP" ? "Friendship" : "Dating"} match`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setSafetyModal("block")}
                    className="rounded-xl p-2 text-purple-200/70 hover:bg-rose-500/15 hover:text-rose-300"
                    title="Block user"
                  >
                    <Ban className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setSafetyModal("report")}
                    className="rounded-xl p-2 text-purple-200/70 hover:bg-amber-500/15 hover:text-amber-300"
                    title="Report user"
                  >
                    <Flag className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Messages Stream */}
              <div className="flex-1 overflow-y-auto px-4 py-5 space-y-3">
                {messages.length === 0 && (
                  <div className="my-6 text-center space-y-3">
                    <p className="text-xs text-purple-200/75">
                      Break the ice with {activeConv.partner.fullName.split(" ")[0]} ✨
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {ICEBREAKERS.map((q) => (
                        <button
                          key={q}
                          onClick={() => sendMessage(q)}
                          className="rounded-full border border-pink-400/30 bg-pink-500/10 px-3.5 py-1.5 text-xs text-pink-100 hover:bg-pink-500/20"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((m) => {
                  const mine = m.senderId === user?.id;
                  return (
                    <div
                      key={m.id}
                      className={`group flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}
                    >
                      {mine && !m.deletedForAll && (
                        <button
                          onClick={() => deleteMessage(m.id)}
                          className="opacity-0 group-hover:opacity-100 rounded-lg p-1 text-purple-300/50 hover:text-rose-300 transition"
                          title="Delete message"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          m.deletedForAll
                            ? "border border-white/10 bg-white/5 italic text-purple-200/55"
                            : mine
                              ? "bg-gradient-to-br from-pink-500 to-purple-600 text-white rounded-br-md shadow-lg"
                              : "bg-white/[0.08] text-purple-50 border border-white/10 rounded-bl-md"
                        }`}
                      >
                        <p className="break-words">{m.content}</p>
                        <div
                          className={`mt-1 flex items-center gap-1 text-[10px] ${
                            mine ? "justify-end text-pink-100/80" : "text-purple-200/55"
                          }`}
                        >
                          <span>{formatMessageTime(m.createdAt)}</span>
                          {mine && !m.deletedForAll && (
                            <span>
                              {m.readAt ? (
                                <CheckCheck className="h-3 w-3 text-cyan-200" />
                              ) : (
                                <Check className="h-3 w-3" />
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {partnerTyping && (
                  <div className="flex items-center gap-2 text-xs text-purple-200/70">
                    <span className="inline-flex gap-1 rounded-2xl bg-white/10 px-3.5 py-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-pink-300 animate-bounce" />
                      <span className="h-1.5 w-1.5 rounded-full bg-pink-300 animate-bounce [animation-delay:120ms]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-pink-300 animate-bounce [animation-delay:240ms]" />
                    </span>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Composer */}
              <div className="relative border-t border-white/10 p-3 bg-[#0e061b]/90">
                {showEmoji && (
                  <div className="absolute bottom-16 left-3 glass-panel rounded-2xl p-3 grid grid-cols-10 gap-1.5 z-20">
                    {EMOJI_QUICK_LIST.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => handleTyping(`${draft}${em}`)}
                        className="rounded-lg p-1 text-lg hover:bg-white/10"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendMessage(draft);
                  }}
                  className="flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={() => setShowEmoji(!showEmoji)}
                    className="rounded-full p-2.5 text-purple-200/75 hover:bg-white/10 hover:text-pink-300"
                    aria-label="Emoji picker"
                  >
                    <Smile className="h-5 w-5" />
                  </button>
                  <input
                    value={draft}
                    onChange={(e) => handleTyping(e.target.value)}
                    placeholder="Write a message…"
                    className="input-cupid rounded-full py-2.5"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="btn-cupid flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:opacity-50"
                    aria-label="Send message"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>

      {activeConv?.partner && (
        <SafetyActionModal
          open={safetyModal !== null}
          mode={safetyModal ?? "report"}
          targetUserId={activeConv.partner.userId}
          targetName={activeConv.partner.fullName}
          onClose={() => setSafetyModal(null)}
          onSuccess={() => {
            if (safetyModal === "block") {
              setConversations((prev) => prev.filter((c) => c.id !== activeConversationId));
              setActiveConv(null);
            }
          }}
        />
      )}
    </AppShell>
  );
}
