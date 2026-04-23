"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { Phone, Video, ChevronLeft, MessageSquare, MoreHorizontal, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import type { DashboardData, Message } from "@/lib/types";
import { createClient } from "@/lib/supabase/browser";
import { markConversationSeenAction } from "@/app/actions";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { MessageInput } from "@/components/chat/message-input";
import { MessageList } from "@/components/chat/message-list";
import { Sidebar } from "@/components/chat/sidebar";

interface ChatShellProps {
  initialData: DashboardData;
}

export function ChatShell({ initialData }: ChatShellProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const conversationChannelRef = useRef<RealtimeChannel | null>(null);
  const [messages, setMessages] = useState<Message[]>(initialData.messages);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [mobileView, setMobileView] = useState<"inbox" | "chat">("inbox");
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeConversation = initialData.conversations.find(
    (item) => item.conversationId === initialData.selectedConversationId
  );

  const partnerName = activeConversation?.type === "dm"
    ? activeConversation.partner?.username ?? "Conversation"
    : activeConversation?.name ?? "Groupe";

  const partnerAvatar = activeConversation?.type === "dm"
    ? activeConversation.partner?.avatar_url
    : activeConversation?.avatar_url;

  useEffect(() => {
    setMessages(initialData.messages);
  }, [initialData.messages]);

  useEffect(() => {
    if (!initialData.selectedConversationId) {
      setMobileView("inbox");
      return;
    }
    setMobileView("chat");
    setReplyingTo(null); // Reset when switching
    void markConversationSeenAction(initialData.selectedConversationId);
  }, [initialData.selectedConversationId]);

  // Presence
  useEffect(() => {
    const presenceChannel = supabase.channel("online-users", {
      config: { presence: { key: initialData.currentUser.id } }
    });
    presenceChannel
      .on("presence", { event: "sync" }, () => {
        setOnlineUserIds(Object.keys(presenceChannel.presenceState()));
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await presenceChannel.track({ online_at: new Date().toISOString() });
        }
      });
    return () => { void supabase.removeChannel(presenceChannel); };
  }, [initialData.currentUser.id, supabase]);

  // Real-time messages
  useEffect(() => {
    if (!initialData.selectedConversationId) return;
    const channel = supabase
      .channel(`conversation:${initialData.selectedConversationId}`)
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "messages",
        filter: `conversation_id=eq.${initialData.selectedConversationId}`
      }, (payload) => {
        setMessages((prev) => {
          const exists = prev.some((item) => item.id === payload.new.id);
          return exists ? prev : [...prev, { ...payload.new as Message, reactions: [] }];
        });
      })
      .on("broadcast", { event: "typing" }, (payload) => {
        const { username, isTyping, userId } = payload.payload;
        if (userId !== initialData.currentUser.id) {
          setTypingUsers((prev) =>
            isTyping ? (prev.includes(username) ? prev : [...prev, username]) : prev.filter((u) => u !== username)
          );
        }
      })
      .subscribe();
    conversationChannelRef.current = channel;
    return () => {
      conversationChannelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [initialData.currentUser.id, initialData.selectedConversationId, supabase]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const publishTypingState = async (isTyping: boolean) => {
    if (!initialData.selectedConversationId || !conversationChannelRef.current) return;
    await conversationChannelRef.current.send({
      type: "broadcast", event: "typing",
      payload: { userId: initialData.currentUser.id, username: initialData.currentUser.username, isTyping }
    });
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[430px] overflow-hidden rounded-none border border-white/8 bg-[rgba(32,35,45,0.62)] text-white backdrop-blur-2xl lg:max-w-[1180px] lg:rounded-[36px] lg:shadow-[0_32px_100px_rgba(0,0,0,0.35)]">
      <nav className="hidden w-[82px] shrink-0 flex-col items-center gap-4 border-r border-white/8 bg-[rgba(255,255,255,0.03)] py-6 backdrop-blur-2xl lg:flex">
        <button
          onClick={() => router.push("/chat")}
          className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-[#2f6bff] shadow-[0_12px_30px_rgba(47,107,255,0.35)]"
        >
          <span className="text-sm font-bold text-white">SK</span>
        </button>
        <button className="flex h-11 w-11 items-center justify-center rounded-[16px] bg-white/5 text-white" title="Messages">
          <MessageSquare className="h-5 w-5" />
        </button>
        <button
          onClick={() => router.push("/profile")}
          className="mt-auto"
          title="Profil"
        >
          <Avatar
            src={initialData.currentUser.avatar_url}
            name={initialData.currentUser.username}
            className="h-11 w-11 border-2 border-white/10"
          />
        </button>
      </nav>

      <aside className={cn(
        "flex flex-col bg-[rgba(255,255,255,0.03)] backdrop-blur-2xl transition-all duration-300 lg:border-r lg:border-white/8",
        mobileView === "inbox"
          ? "fixed inset-0 z-20 w-full"
          : "fixed inset-0 z-20 w-full -translate-x-full pointer-events-none",
        "lg:relative lg:translate-x-0 lg:pointer-events-auto lg:w-[340px] lg:shrink-0"
      )}>
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/6 bg-[#2f6bff] px-5 lg:hidden">
          <h1 className="text-base font-semibold tracking-tight">HiChat</h1>
          <button onClick={() => router.push("/profile")}>
            <Avatar src={initialData.currentUser.avatar_url} name={initialData.currentUser.username} className="h-9 w-9 border border-white/20" />
          </button>
        </div>
        <Sidebar
          conversations={initialData.conversations}
          users={initialData.users}
          selectedConversationId={initialData.selectedConversationId}
          onlineUserIds={onlineUserIds}
          activeStories={initialData.activeStories}
          onStartChat={() => setMobileView("chat")}
        />
      </aside>

      <main className={cn(
        "flex flex-col flex-1 min-w-0 transition-all duration-300",
        mobileView === "chat"
          ? "fixed inset-0 z-30 bg-[rgba(31,35,45,0.72)] backdrop-blur-2xl"
          : "hidden",
        "lg:relative lg:flex lg:z-0 lg:bg-transparent"
      )}>
        {activeConversation ? (
          <>
            <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/6 bg-[#2f6bff] px-4 lg:px-6">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => { setMobileView("inbox"); router.push("/chat"); }}
                  className="mr-1 text-white/85 lg:hidden"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div className="relative">
                  <Avatar
                    src={partnerAvatar}
                    name={partnerName}
                    className="h-10 w-10 border border-white/20"
                  />
                  {activeConversation.type === "dm" && activeConversation.partner && onlineUserIds.includes(activeConversation.partner.id) && (
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#2f6bff] bg-emerald-400" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold leading-none">{partnerName}</p>
                  <p className="mt-0.5 text-[11px] text-white/70">
                    {activeConversation.type === "dm" && activeConversation.partner && onlineUserIds.includes(activeConversation.partner.id)
                      ? "En ligne"
                      : "Hors ligne"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25">
                  <Phone className="h-4 w-4" />
                </button>
                <button className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25">
                  <Video className="h-4 w-4" />
                </button>
                <button className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25">
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div ref={scrollRef} className="flex-1 overflow-y-auto bg-[rgba(255,255,255,0.01)] px-4 py-4 lg:px-8 lg:py-6">
              {typingUsers.length > 0 && (
                <div className="mb-3 flex items-center gap-2 opacity-60">
                  <div className="flex gap-1">
                    <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                  <span className="text-[11px] text-slate-500">{typingUsers.join(", ")} écrit...</span>
                </div>
              )}
              <MessageList
                currentUser={initialData.currentUser}
                messages={messages}
                theme={activeConversation.theme}
                members={activeConversation.members}
                onReply={setReplyingTo}
              />
            </div>

            <div className="shrink-0 border-t border-white/8 bg-[rgba(255,255,255,0.03)] px-4 py-3 backdrop-blur-2xl lg:px-6 lg:py-4" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
              <MessageInput
                conversationId={activeConversation.conversationId}
                onTyping={(v) => void publishTypingState(v)}
                replyingTo={replyingTo}
                onCancelReply={() => setReplyingTo(null)}
              />
            </div>
          </>
        ) : (
          <div className="hidden flex-1 flex-col items-center justify-center bg-[rgba(255,255,255,0.02)] p-12 text-center lg:flex">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-[28px] bg-[#2f6bff] shadow-[0_16px_32px_rgba(47,107,255,0.28)]">
              <MessageSquare className="h-9 w-9 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Choisissez une discussion</h2>
            <p className="text-slate-500 max-w-xs leading-relaxed text-sm">
              Sélectionnez une conversation dans la liste ou démarrez-en une nouvelle.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
