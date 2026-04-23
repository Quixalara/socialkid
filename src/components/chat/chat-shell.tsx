"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { Phone, Video, ChevronLeft, MessageCircle, MoreVertical } from "lucide-react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import type { DashboardData, Message } from "@/lib/types";
import { createClient } from "@/lib/supabase/browser";
import { markConversationSeenAction } from "@/app/actions";
import { cn } from "@/lib/utils";
import { GlassCard } from "@/components/glass-card";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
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
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeConversation = initialData.conversations.find(
    (item) => item.conversationId === initialData.selectedConversationId
  );

  useEffect(() => {
    setMessages(initialData.messages);
  }, [initialData.messages]);

  useEffect(() => {
    if (!initialData.selectedConversationId) {
      setMobileView("inbox");
      return;
    }

    setMobileView("chat");
    void markConversationSeenAction(initialData.selectedConversationId);
  }, [initialData.selectedConversationId]);

  useEffect(() => {
    const presenceChannel = supabase.channel("online-users", {
      config: {
        presence: {
          key: initialData.currentUser.id
        }
      }
    });

    presenceChannel
      .on("presence", { event: "sync" }, () => {
        const state = presenceChannel.presenceState();
        setOnlineUserIds(Object.keys(state));
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await presenceChannel.track({
            online_at: new Date().toISOString()
          });
        }
      });

    return () => {
      void supabase.removeChannel(presenceChannel);
    };
  }, [initialData.currentUser.id, supabase]);

  useEffect(() => {
    if (!initialData.selectedConversationId) {
      return;
    }

    const channel = supabase
      .channel(`conversation:${initialData.selectedConversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${initialData.selectedConversationId}`
        },
        (payload) => {
          setMessages((prev) => {
            const exists = prev.some((item) => item.id === payload.new.id);
            return exists ? prev : [...prev, { ...payload.new as Message, reactions: [] }];
          });
        }
      )
      .on("broadcast", { event: "typing" }, (payload) => {
        const { username, isTyping, userId } = payload.payload;
        if (userId !== initialData.currentUser.id) {
          setTypingUsers((prev) => {
            if (isTyping) {
              return prev.includes(username) ? prev : [...prev, username];
            } else {
              return prev.filter((u) => u !== username);
            }
          });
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
      type: "broadcast",
      event: "typing",
      payload: {
        userId: initialData.currentUser.id,
        username: initialData.currentUser.username,
        isTyping
      }
    });
  };

  return (
    <div className="flex h-[100dvh] flex-col bg-[#050814] text-white overflow-hidden lg:h-screen lg:flex-row lg:gap-6 lg:p-6">
      
      {/* Mobile Top Bar */}
      <div className="flex items-center justify-between border-b border-white/10 bg-black/40 p-4 backdrop-blur-xl lg:hidden">
        {mobileView === "chat" ? (
          <button onClick={() => router.push("/chat")} className="flex items-center gap-2 text-cyan-400">
            <ChevronLeft className="h-6 w-6" />
            <span className="text-sm font-medium">Inbox</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-cyan-400/20 flex items-center justify-center border border-cyan-400/30">
              <span className="text-cyan-400 font-bold text-xs">SK</span>
            </div>
            <h1 className="text-lg font-bold">SocialKid</h1>
          </div>
        )}
        
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/profile")} className="transition-transform active:scale-95">
            <Avatar 
               src={initialData.currentUser.avatar_url} 
               name={initialData.currentUser.username} 
               className="h-8 w-8 border border-white/20"
            />
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden lg:gap-6">
        
        {/* Sidebar / Inbox */}
        <aside
          className={cn(
            "fixed inset-0 z-20 flex flex-col bg-[#050814] transition-all duration-300 lg:static lg:z-0 lg:flex lg:w-[360px] lg:bg-transparent",
            (mobileView === "inbox" || !initialData.selectedConversationId) ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          )}
        >
          <Sidebar
            conversations={initialData.conversations}
            users={initialData.users}
            selectedConversationId={initialData.selectedConversationId}
            onlineUserIds={onlineUserIds}
          />
        </aside>

        {/* Chat Window */}
        <main
          className={cn(
             "flex flex-1 flex-col transition-all duration-300",
             (mobileView === "chat" && initialData.selectedConversationId) ? "translate-x-0" : "translate-x-full lg:translate-x-0",
             "fixed inset-0 z-30 bg-[#050814] lg:static lg:z-0 lg:bg-transparent"
          )}
        >
          <GlassCard className="flex flex-1 flex-col overflow-hidden border-none shadow-none lg:rounded-[32px] lg:border lg:border-white/10 lg:shadow-2xl">
            {activeConversation ? (
              <>
                <div className="flex items-center justify-between border-b border-white/5 bg-white/4 p-4 lg:p-6 backdrop-blur-md">
                  <div className="flex items-center gap-3">
                    <Avatar
                      src={activeConversation.type === "dm" ? activeConversation.partner?.avatar_url : activeConversation.avatar_url}
                      name={activeConversation.type === "dm" ? activeConversation.partner?.username || "U" : (activeConversation.name || "G")}
                      className="h-10 w-10 lg:h-12 lg:w-12 border border-white/10"
                    />
                    <div>
                      <h2 className="text-sm font-semibold lg:text-lg">
                        {activeConversation.type === "dm" ? activeConversation.partner?.username : activeConversation.name}
                      </h2>
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        <p className="text-[10px] text-slate-400 lg:text-xs">En ligne</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 lg:gap-3">
                     <Button variant="ghost" size="icon" className="text-slate-400 hover:text-white lg:h-11 lg:w-11">
                       <Phone className="h-5 w-5" />
                     </Button>
                     <Button variant="ghost" size="icon" className="text-slate-400 hover:text-white lg:h-11 lg:w-11">
                       <Video className="h-5 w-5" />
                     </Button>
                     <Button variant="ghost" size="icon" className="text-slate-400 hover:text-white lg:h-11 lg:w-11">
                       <MoreVertical className="h-5 w-5" />
                     </Button>
                  </div>
                </div>

                <div ref={scrollRef} className="hide-scrollbar flex-1 space-y-4 overflow-y-auto p-4 lg:p-8 bg-black/20">
                  <MessageList 
                     currentUser={initialData.currentUser} 
                     messages={messages} 
                     theme={activeConversation.theme}
                     members={activeConversation.members}
                  />
                </div>

                <div className="border-t border-white/10 bg-black/40 p-4 lg:p-6 backdrop-blur-lg">
                  {typingUsers.length > 0 && (
                    <p className="mb-2 text-[10px] text-cyan-400 animate-pulse font-medium">
                      {typingUsers.join(", ")} {typingUsers.length > 1 ? "écrivent" : "écrit"}...
                    </p>
                  )}
                  <MessageInput
                    conversationId={activeConversation.conversationId}
                    onTyping={(value) => void publishTypingState(value)}
                  />
                </div>
              </>
            ) : (
              <div className="hidden flex-1 flex-col items-center justify-center p-12 text-center lg:flex bg-black/20">
                <div className="mb-8 rounded-[40px] bg-gradient-to-br from-cyan-400/20 to-blue-500/20 p-10 border border-white/10">
                  <MessageCircle className="h-16 w-16 text-cyan-400" />
                </div>
                <h2 className="text-4xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                  Sélectionnez une discussion
                </h2>
                <p className="mt-6 max-w-sm text-slate-400 leading-relaxed text-lg">
                  Commencez à discuter en choisissant un contact dans la liste à gauche ou en créant un groupe.
                </p>
              </div>
            )}
          </GlassCard>
        </main>
      </div>
    </div>
  );
}
