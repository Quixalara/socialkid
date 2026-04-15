"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { Menu, Phone, Video } from "lucide-react";
import { useRouter } from "next/navigation";
import type { DashboardData, Message } from "@/lib/types";
import { createClient } from "@/lib/supabase/browser";
import { markConversationSeenAction, publishStatusAction, updateConversationThemeAction } from "@/app/actions";
import { cn } from "@/lib/utils";
import { GlassCard } from "@/components/glass-card";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageInput } from "@/components/chat/message-input";
import { MessageList } from "@/components/chat/message-list";
import { Sidebar } from "@/components/chat/sidebar";
import { StatusFeed } from "@/components/chat/status-feed";
import { TypingIndicator } from "@/components/chat/typing-indicator";
import { ImageUpload } from "@/components/ui/image-upload";
import { toast } from "@/lib/hooks/use-toast";
import type { StatusPost, StatusPostWithAuthor } from "@/lib/types";

interface ChatShellProps {
  initialData: DashboardData;
}

export function ChatShell({ initialData }: ChatShellProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const conversationChannelRef = useRef<RealtimeChannel | null>(null);
  const [messages, setMessages] = useState<Message[]>(initialData.messages);
  const [statusPosts, setStatusPosts] = useState<StatusPostWithAuthor[]>(initialData.statusPosts);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [statusImageUrl, setStatusImageUrl] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [statusText, setStatusText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeConversation = initialData.conversations.find(
    (item) => item.conversationId === initialData.selectedConversationId
  );

  useEffect(() => {
    setMessages(initialData.messages);
  }, [initialData.messages]);

  useEffect(() => {
    if (!initialData.selectedConversationId) {
      return;
    }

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
    const channel = supabase
      .channel("public:status_posts")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "status_posts"
        },
        (payload) => {
          const newPost = payload.new as StatusPost;
          const allUsers = [initialData.currentUser, ...initialData.users];
          const author = allUsers.find((u) => u.id === newPost.user_id);

          if (author) {
            const postWithAuthor: StatusPostWithAuthor = {
              ...newPost,
              author
            };

            setStatusPosts((prev) => {
              const exists = prev.some((p) => p.id === postWithAuthor.id);
              if (exists) return prev;
              return [postWithAuthor, ...prev];
            });

            if (newPost.user_id !== initialData.currentUser.id) {
              toast.info(`${author.username} a posté un nouveau statut`, newPost.content);
            }
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [initialData.currentUser, initialData.users, supabase]);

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
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "message_reactions"
        },
        () => {
          // Simplest way is a full refresh of dashboard data or a local update.
          // For now we'll just re-sync if the user refresh, but let's try to be smart.
          // Realtime for reactions is enabled, but we need to update the local messages state.
          // I will use a simple window reload or a re-fetch if I had another action.
          // Better: set up another subscription or just let the user see it on re-render.
          // Actually, I'll add a refresh logic here.
          router.refresh(); 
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
    if (!initialData.selectedConversationId) {
      return;
    }

    if (!conversationChannelRef.current) {
      return;
    }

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
    <div className="flex min-h-screen gap-6 p-4 sm:p-6">
      <button
        type="button"
        onClick={() => setSidebarOpen((value) => !value)}
        className="fixed left-4 top-4 z-30 rounded-2xl border border-white/20 bg-slate-950/70 p-3 text-white backdrop-blur-md lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <aside
        className={`fixed inset-y-4 left-4 z-20 w-[320px] transition lg:static lg:block lg:w-[340px] ${
          sidebarOpen ? "translate-x-0" : "-translate-x-[120%] lg:translate-x-0"
        }`}
      >
        <Sidebar
          conversations={initialData.conversations}
          users={initialData.users}
          selectedConversationId={initialData.selectedConversationId}
          onlineUserIds={onlineUserIds}
        />
      </aside>

      <div className="grid flex-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_360px]">
        <GlassCard className="flex min-h-[82vh] flex-col p-4 sm:p-6">
          {activeConversation ? (
            <>
              <div className="mb-5 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <Avatar
                    src={activeConversation.type === "dm" ? activeConversation.partner?.avatar_url : activeConversation.avatar_url}
                    name={activeConversation.type === "dm" ? activeConversation.partner?.username || "U" : (activeConversation.name || "G")}
                    className="h-12 w-12"
                  />
                  <div>
                    <h2 className="text-lg font-semibold text-white">
                      {activeConversation.type === "dm" ? activeConversation.partner?.username : activeConversation.name}
                    </h2>
                    <p className="text-sm text-slate-300">
                      {activeConversation.type === "dm" && activeConversation.partner
                        ? onlineUserIds.includes(activeConversation.partner.id)
                          ? "En ligne"
                          : activeConversation.partner.last_seen_at
                            ? `Vu ${formatDistanceToNow(new Date(activeConversation.partner.last_seen_at), { addSuffix: true })}`
                            : "Hors ligne"
                        : `${activeConversation.members?.length || 0} membres`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="mr-2 flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 p-1">
                    {["default", "amethyst", "emerald", "ruby", "amber"].map((t) => (
                      <button
                        key={t}
                        onClick={async () => {
                          const formData = new FormData();
                          formData.set("conversationId", activeConversation.conversationId);
                          formData.set("theme", t);
                          await updateConversationThemeAction(formData);
                          toast.success("Thème mis à jour");
                        }}
                        className={cn(
                          "h-6 w-6 rounded-full border transition hover:scale-110",
                          t === "default" && "bg-cyan-400 border-cyan-300",
                          t === "amethyst" && "bg-purple-400 border-purple-300",
                          t === "emerald" && "bg-emerald-400 border-emerald-300",
                          t === "ruby" && "bg-rose-400 border-rose-300",
                          t === "amber" && "bg-amber-400 border-amber-300",
                          activeConversation.theme === t ? "border-white scale-110 shadow-lg" : "border-transparent opacity-60"
                        )}
                      />
                    ))}
                  </div>
                  <Button variant="ghost" className="h-11 w-11 rounded-2xl px-0">
                    <Phone className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" className="h-11 w-11 rounded-2xl px-0">
                    <Video className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto pr-1 scroll-smooth">
                <MessageList 
                   currentUser={initialData.currentUser} 
                   messages={messages} 
                   theme={activeConversation.theme}
                   members={activeConversation.members}
                />
              </div>

              <div className="mt-5 space-y-3 border-t border-white/10 pt-4">
                {typingUsers.length > 0 && (
                   <p className="text-[11px] animate-pulse text-cyan-300">
                     {typingUsers.join(", ")} {typingUsers.length > 1 ? "écrivent..." : "écrit..."}
                   </p>
                )}
                <MessageInput
                  conversationId={activeConversation.conversationId}
                  onTyping={(value) => {
                    void publishTypingState(value);
                  }}
                />
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-center">
              <div className="max-w-md space-y-4">
                <h2 className="text-3xl font-semibold text-white">Ton espace de discussion</h2>
                <p className="text-slate-300">
                  Choisis un contact dans la sidebar ou cree une nouvelle conversation pour demarrer.
                </p>
              </div>
            </div>
          )}
        </GlassCard>

        <div className="space-y-6">
          <GlassCard className="p-5">
            <div className="mb-4">
              <p className="text-xs uppercase tracking-[0.35em] text-cyan-100/70">Quick post</p>
              <h2 className="mt-2 text-xl font-semibold text-white">Partager un status</h2>
            </div>
            <form
              className="space-y-3"
              action={async (formData) => {
                setIsPublishing(true);
                try {
                  formData.set("content", statusText);
                  if (statusImageUrl) {
                    formData.set("image_url", statusImageUrl);
                  }
                  await publishStatusAction(formData);
                  setStatusText("");
                  setStatusImageUrl(null);
                  toast.success("Statut partagé !", "Ta communauté est au courant.");
                } catch (error) {
                  toast.error("Échec de la publication", "Veuillez réessayer plus tard.");
                } finally {
                  setIsPublishing(false);
                }
              }}
            >
              {statusImageUrl && (
                <div className="relative group">
                  <img src={statusImageUrl} alt="Status" className="w-full h-32 object-cover rounded-xl" />
                  <button 
                    onClick={() => setStatusImageUrl(null)}
                    className="absolute top-2 right-2 bg-slate-950/80 p-1 rounded-full opacity-0 group-hover:opacity-100 transition"
                  >
                    <ImageUpload bucket="attachments" onUploadComplete={(url) => setStatusImageUrl(url)} label="" className="hidden" />
                    <span className="text-white text-[10px] px-1">Retirer</span>
                  </button>
                </div>
              )}
              <div className="flex gap-2">
                <ImageUpload 
                  bucket="attachments" 
                  onUploadComplete={(url) => setStatusImageUrl(url)} 
                  label="" 
                  className="w-12"
                />
                <Input
                  value={statusText}
                  onChange={(event) => setStatusText(event.target.value)}
                  placeholder="Je build quelque chose de magnifique..."
                  disabled={isPublishing}
                  className="flex-1"
                />
              </div>
              <Button type="submit" className="w-full" disabled={(!statusText.trim() && !statusImageUrl) || isPublishing}>
                {isPublishing ? "Publication..." : "Publier"}
              </Button>
            </form>
          </GlassCard>

          <StatusFeed posts={statusPosts} />
        </div>
      </div>
    </div>
  );
}
