"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { MessageSquareMore, Plus, Search } from "lucide-react";
import { useState, useTransition } from "react";
import { createConversationAction, createGroupAction } from "@/app/actions";
import { toast } from "@/lib/hooks/use-toast";
import type { AppUser, ConversationPreview } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlassCard } from "@/components/glass-card";
import { cn } from "@/lib/utils";

interface SidebarProps {
  conversations: ConversationPreview[];
  users: AppUser[];
  selectedConversationId: string | null;
  onlineUserIds: string[];
}

export function Sidebar({
  conversations,
  users,
  selectedConversationId,
  onlineUserIds
}: SidebarProps) {
  const [query, setQuery] = useState("");
  const [selectedUserId, setSelectedUserId] = useState(users[0]?.id ?? "");
  const [pending, startTransition] = useTransition();
  const [showGroupCreate, setShowGroupCreate] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);

  const filtered = conversations.filter((conversation) => {
    const name = conversation.type === "dm" 
      ? conversation.partner?.username 
      : (conversation.name || "Groupe sans nom");
    const haystack = `${name} ${conversation.lastMessage?.content ?? ""}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });

  const toggleMember = (userId: string) => {
    setSelectedGroupMembers(prev => 
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  return (
    <GlassCard className="flex h-full flex-col p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-cyan-100/70">Messages</p>
          <h2 className="mt-1 text-2xl font-semibold text-white">Inbox</h2>
        </div>
        <div className="rounded-2xl border border-white/15 bg-white/8 p-3 text-cyan-200">
          <MessageSquareMore className="h-5 w-5" />
        </div>
      </div>

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Chercher une conversation"
          className="pl-11"
        />
      </div>

      <div className="mb-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          {!showGroupCreate ? (
            <form
              className="flex flex-1 items-center gap-2"
              action={(formData) => {
                formData.set("partnerId", selectedUserId);
                startTransition(async () => {
                  await createConversationAction(formData);
                  toast.success("Chat démarré");
                });
              }}
            >
              <select
                value={selectedUserId}
                onChange={(event) => setSelectedUserId(event.target.value)}
                className="h-11 flex-1 rounded-2xl border border-white/20 bg-white/10 px-4 text-sm text-white outline-none backdrop-blur-md"
              >
                {users.map((user) => (
                  <option key={user.id} value={user.id} className="bg-slate-900">
                    {user.username}
                  </option>
                ))}
              </select>
              <Button type="submit" disabled={pending || !selectedUserId} className="h-11 px-4">
                <Plus className="h-4 w-4" />
              </Button>
            </form>
          ) : (
            <div className="w-full space-y-3 rounded-[24px] border border-cyan-300/20 bg-cyan-300/5 p-3">
              <Input
                placeholder="Nom du groupe..."
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="h-10 border-white/10"
              />
              <div className="flex max-h-[120px] flex-wrap gap-2 overflow-y-auto pr-1">
                {users.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => toggleMember(user.id)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs transition",
                      selectedGroupMembers.includes(user.id)
                        ? "border-cyan-400 bg-cyan-400/20 text-white"
                        : "border-white/10 bg-white/5 text-slate-400"
                    )}
                  >
                    {user.username}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <Button 
                  className="h-9 flex-1" 
                  disabled={pending || !groupName.trim() || selectedGroupMembers.length === 0}
                  onClick={() => {
                    const formData = new FormData();
                    formData.set("name", groupName);
                    formData.set("userIds", JSON.stringify(selectedGroupMembers));
                    startTransition(async () => {
                      await createGroupAction(formData);
                      setShowGroupCreate(false);
                      setGroupName("");
                      setSelectedGroupMembers([]);
                      toast.success("Groupe créé !");
                    });
                  }}
                >
                  Créer
                </Button>
                <Button variant="ghost" className="h-9 px-3" onClick={() => setShowGroupCreate(false)}>Annuler</Button>
              </div>
            </div>
          )}
          
          {!showGroupCreate && (
             <Button variant="outline" className="h-11 px-3 border-dashed" onClick={() => setShowGroupCreate(true)}>
               Groupe
             </Button>
          )}
        </div>
      </div>

      <div className="space-y-2 overflow-y-auto pr-1">
        {filtered.length ? (
          filtered.map((conversation) => {
            const online = onlineUserIds.includes(conversation.partner.id);
            return (
              <Link
                key={conversation.conversationId}
                href={`/chat?conversation=${conversation.conversationId}`}
                className={cn(
                  "flex items-start gap-3 rounded-[24px] border p-3 transition hover:-translate-y-0.5 hover:bg-white/12",
                  selectedConversationId === conversation.conversationId
                    ? "border-cyan-300/20 bg-cyan-300/10"
                    : "border-white/10 bg-white/6"
                )}
              >
                <div className="relative">
                  <Avatar 
                    src={conversation.type === "dm" ? conversation.partner?.avatar_url : conversation.avatar_url} 
                    name={conversation.type === "dm" ? conversation.partner?.username : (conversation.name || "G")} 
                  />
                  {conversation.type === "dm" && conversation.partner && (
                    <span
                      className={cn(
                        "absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-slate-950",
                        onlineUserIds.includes(conversation.partner.id) ? "bg-emerald-400" : "bg-slate-500"
                      )}
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-white">
                      {conversation.type === "dm" ? conversation.partner?.username : conversation.name}
                    </p>
                    <span className="text-[11px] text-slate-400">
                      {formatDistanceToNow(new Date(conversation.updatedAt), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="truncate text-sm text-slate-300">
                    {conversation.lastMessage?.content ?? "Nouvelle discussion"}
                  </p>
                </div>
                {conversation.unreadCount > 0 && (
                  <div className="rounded-full bg-cyan-300 px-2 py-1 text-[10px] font-bold text-slate-950">
                    {conversation.unreadCount}
                  </div>
                )}
              </Link>
            );
          })
        ) : (
          <div className="rounded-[24px] border border-dashed border-white/15 bg-white/5 p-5 text-sm text-slate-400">
            Rien ne correspond a cette recherche.
          </div>
        )}
      </div>
    </GlassCard>
  );
}
