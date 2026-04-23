"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Search, Plus, Users, Hash, UserPlus, Edit3 } from "lucide-react";
import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createConversationAction, createGroupAction } from "@/app/actions";
import { toast } from "@/lib/hooks/use-toast";
import type { AppUser, ConversationPreview, StoryWithAuthor } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { StoriesBar } from "@/components/chat/stories-bar";

interface SidebarProps {
  conversations: ConversationPreview[];
  users: AppUser[];
  selectedConversationId: string | null;
  onlineUserIds: string[];
  activeStories: StoryWithAuthor[];
  onStartChat?: () => void;
}

export function Sidebar({
  conversations,
  users,
  selectedConversationId,
  onlineUserIds,
  activeStories,
  onStartChat
}: SidebarProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();
  const [showGroupCreate, setShowGroupCreate] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);

  const filteredConversations = conversations.filter((c) => {
    const name = c.type === "dm" ? c.partner?.username : (c.name || "Groupe");
    return `${name} ${c.lastMessage?.content ?? ""}`.toLowerCase().includes(query.toLowerCase());
  });

  const discoveryUsers = users.filter((u) => {
    const hasConv = conversations.some(c => c.type === "dm" && c.partner?.id === u.id);
    return !hasConv && u.username.toLowerCase().includes(query.toLowerCase());
  });

  const startChat = (userId: string) => {
    const fd = new FormData();
    fd.set("partnerId", userId);
    startTransition(async () => {
      const result = await createConversationAction(fd);
      if (result?.conversationId) {
        router.push(`/chat?conversation=${result.conversationId}`);
        onStartChat?.();
      } else if (result?.error) {
        toast.error("Erreur", result.error);
      }
    });
  };

  const toggleMember = (id: string) =>
    setSelectedGroupMembers(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);

  const totalUnread = conversations.reduce((n, c) => n + c.unreadCount, 0);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="hidden bg-[#2f6bff] px-5 pb-4 pt-5 lg:block">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-white tracking-tight leading-none">HiChat</h2>
            {totalUnread > 0 && (
              <p className="mt-1 text-[11px] text-white/70">{totalUnread} non lu{totalUnread > 1 ? "s" : ""}</p>
            )}
          </div>
          <button
            onClick={() => setShowGroupCreate(v => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30"
          >
            {showGroupCreate ? <Plus className="h-4 w-4 rotate-45 transition-transform" /> : <Edit3 className="h-4 w-4" />}
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/60" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Rechercher..."
            className="h-11 w-full rounded-full border border-white/20 bg-white/12 pl-9 pr-3 text-sm text-white placeholder:text-white/60 outline-none transition focus:bg-white/20"
          />
        </div>
      </div>

      <div className="bg-[#2f6bff] px-4 pb-4 pt-3 lg:hidden">
        <div className="flex items-center gap-2 mb-3">
          <h2 className="flex-1 text-xl font-semibold">Chats
            {totalUnread > 0 && (
              <span className="ml-2 text-sm font-normal text-white/70">({totalUnread})</span>
            )}
          </h2>
          <button
            onClick={() => setShowGroupCreate(v => !v)}
            className="flex h-9 items-center gap-1.5 rounded-full bg-white/18 px-3 text-sm font-medium text-white transition active:scale-95"
          >
            <Plus className="h-4 w-4" />
            Nouveau
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/60" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Rechercher..."
            className="h-11 w-full rounded-full border border-white/20 bg-white/12 pl-9 pr-3 text-sm text-white placeholder:text-white/60 outline-none transition"
          />
        </div>
      </div>

      <div className="border-b border-white/8 bg-[rgba(255,255,255,0.02)] px-4 backdrop-blur-xl">
        <StoriesBar stories={activeStories} />
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto bg-[rgba(255,255,255,0.01)] px-2 pb-4">
        <AnimatePresence>
          {showGroupCreate && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mb-2 space-y-2 rounded-[22px] border border-white/10 bg-white/6 p-3 backdrop-blur-xl">
                <div className="flex items-center gap-2">
                  <Hash className="h-3.5 w-3.5 text-[#73a0ff]" />
                  <span className="text-xs font-bold uppercase tracking-widest text-[#73a0ff]">Nouveau Groupe</span>
                </div>
                <input
                  placeholder="Nom du groupe..."
                  value={groupName}
                  onChange={e => setGroupName(e.target.value)}
                  className="h-10 w-full rounded-[16px] border border-white/10 bg-white/6 px-3 text-sm text-white placeholder:text-slate-500 outline-none backdrop-blur-xl"
                />
                <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                  {users.map(u => (
                    <button key={u.id} onClick={() => toggleMember(u.id)}
                      className={cn("rounded-lg px-2.5 py-1 text-xs font-medium transition",
                        selectedGroupMembers.includes(u.id)
                          ? "bg-[#2f6bff] text-white"
                          : "bg-white/5 text-slate-400 hover:bg-white/10"
                      )}>
                      {u.username}
                    </button>
                  ))}
                </div>
                <button
                  disabled={pending || !groupName.trim() || selectedGroupMembers.length === 0}
                  onClick={() => {
                    const fd = new FormData();
                    fd.set("name", groupName);
                    fd.set("userIds", JSON.stringify(selectedGroupMembers));
                    startTransition(async () => {
                      await createGroupAction(fd);
                      setShowGroupCreate(false); setGroupName(""); setSelectedGroupMembers([]);
                      toast.success("Groupe créé !");
                    });
                  }}
                  className="blue-pill h-10 w-full rounded-full text-sm font-semibold text-white transition disabled:opacity-40"
                >
                  Créer le groupe
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {filteredConversations.length > 0 ? filteredConversations.map((c) => {
          const isActive = selectedConversationId === c.conversationId;
          const online = c.partner ? onlineUserIds.includes(c.partner.id) : false;
          const name = c.type === "dm" ? c.partner?.username : c.name;
          const avatar = c.type === "dm" ? c.partner?.avatar_url : c.avatar_url;

          return (
            <Link
              key={c.conversationId}
              href={`/chat?conversation=${c.conversationId}`}
              onClick={onStartChat}
              className={cn(
                "flex items-center gap-3 rounded-[20px] p-3 transition-all duration-150",
                isActive
                  ? "bg-white/8 border border-white/12 backdrop-blur-xl"
                  : "border border-transparent hover:bg-white/4"
              )}
            >
              <div className="relative shrink-0">
                <Avatar
                  src={avatar}
                  name={name || "?"}
                  className={cn("h-12 w-12 border", isActive ? "border-[#5d8cff]/50" : "border-white/5")}
                />
                {c.type === "dm" && (
                  <span className={cn(
                    "absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#232733]",
                    online ? "bg-emerald-500" : "bg-slate-700"
                  )} />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-1">
                  <p className={cn("truncate text-sm font-semibold", isActive ? "text-white" : "text-slate-200")}>
                    {name}
                  </p>
                  <span className="shrink-0 text-[10px] text-slate-500" suppressHydrationWarning>
                    {c.updatedAt ? formatDistanceToNow(new Date(c.updatedAt), { addSuffix: false }) : ""}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {c.lastMessage?.content || "Démarrer la conversation..."}
                </p>
              </div>
              {c.unreadCount > 0 && (
                <span className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#2f6bff] px-1.5 text-[10px] font-bold text-white">
                  {c.unreadCount}
                </span>
              )}
            </Link>
          );
        }) : !query && (
          <div className="py-10 text-center text-slate-600 text-sm">
            <p>Pas encore de conversations.</p>
            <p className="text-xs mt-1">Cherchez un utilisateur ci-dessous.</p>
          </div>
        )}

        {(query || discoveryUsers.length > 0) && (
          <div className="pt-3">
            <p className="mb-2 flex items-center gap-1.5 px-1 text-[10px] font-bold uppercase tracking-widest text-slate-600">
              <UserPlus className="h-3 w-3" /> Découvrir
            </p>
            <div className="space-y-1">
              {discoveryUsers.slice(0, 6).map(u => (
                <div key={u.id}
                  className="flex items-center gap-3 rounded-[18px] px-2.5 py-2 transition hover:bg-white/4"
                >
                  <Avatar src={u.avatar_url} name={u.username} className="h-9 w-9" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-200">@{u.username}</p>
                    <p className="text-[11px] text-slate-600">Membre SocialKid</p>
                  </div>
                  <button
                    disabled={pending}
                    onClick={() => startChat(u.id)}
                    className="h-8 rounded-full bg-[#2f6bff]/15 px-3 text-xs font-semibold text-[#6ea0ff] transition hover:bg-[#2f6bff] hover:text-white active:scale-95"
                  >
                    Message
                  </button>
                </div>
              ))}
              {query && discoveryUsers.length === 0 && filteredConversations.length === 0 && (
                <p className="text-center text-xs text-slate-600 py-4">Aucun résultat pour "{query}"</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
