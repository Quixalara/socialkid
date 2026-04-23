"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { MessageSquareMore, Plus, Search, Users, UserPlus, Hash } from "lucide-react";
import { useState, useTransition, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
  const [pending, startTransition] = useTransition();
  const [showGroupCreate, setShowGroupCreate] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);

  const filteredConversations = conversations.filter((conversation) => {
    const name = conversation.type === "dm" 
      ? conversation.partner?.username 
      : (conversation.name || "Groupe sans nom");
    const haystack = `${name} ${conversation.lastMessage?.content ?? ""}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });

  const discoveryUsers = users.filter((user) => {
    const hasConversation = conversations.some(c => c.type === "dm" && c.partner?.id === user.id);
    return !hasConversation && user.username.toLowerCase().includes(query.toLowerCase());
  });

  const startChat = (userId: string) => {
    const formData = new FormData();
    formData.set("partnerId", userId);
    startTransition(async () => {
      await createConversationAction(formData);
      toast.success("Discussion démarrée !");
    });
  };

  const toggleMember = (userId: string) => {
    setSelectedGroupMembers(prev => 
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  return (
    <GlassCard className="flex h-full flex-col overflow-hidden border-none shadow-none lg:rounded-[32px] lg:border lg:border-white/10 lg:shadow-2xl">
      {/* Header */}
      <div className="p-6 pb-2">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white tracking-tight">Messages</h2>
          <Button 
            variant="ghost" 
            size="icon" 
            className="rounded-full bg-white/5 hover:bg-white/10 text-cyan-400"
            onClick={() => setShowGroupCreate(!showGroupCreate)}
          >
            {showGroupCreate ? <Plus className="h-5 w-5 rotate-45 transition-transform" /> : <Users className="h-5 w-5" />}
          </Button>
        </div>

        <div className="relative group">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-cyan-400" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher sur SocialKid..."
            className="pl-11 h-11 bg-white/5 border-white/5 focus:border-cyan-400/50 rounded-2xl transition-all"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto hide-scrollbar p-4 space-y-6">
        
        {/* Dynamic View: Group Creation */}
        {showGroupCreate && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4 rounded-3xl border border-cyan-400/20 bg-cyan-400/5 p-4"
          >
            <div className="flex items-center gap-2 mb-2">
              <Hash className="h-4 w-4 text-cyan-400" />
              <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">Nouveau Groupe</span>
            </div>
            <Input
              placeholder="Nom du groupe..."
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="h-10 border-white/10 bg-black/20"
            />
            <div className="flex max-h-[120px] flex-wrap gap-2 overflow-y-auto pr-1">
              {users.map((user) => (
                <button
                  key={user.id}
                  onClick={() => toggleMember(user.id)}
                  className={cn(
                    "rounded-xl border px-3 py-1.5 text-xs font-medium transition-all",
                    selectedGroupMembers.includes(user.id)
                      ? "border-cyan-400 bg-cyan-400 text-black shadow-[0_0_15px_rgba(34,211,238,0.3)]"
                      : "border-white/10 bg-white/5 text-slate-400 hover:bg-white/10"
                  )}
                >
                  {user.username}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button 
                className="h-10 flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold" 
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
            </div>
          </motion.div>
        )}

        {/* Discussions Section */}
        <section className="space-y-2">
          <div className="px-2 flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Conversations</p>
          </div>
          
          <div className="space-y-1">
            {filteredConversations.length > 0 ? (
              filteredConversations.map((conversation) => {
                const isActive = selectedConversationId === conversation.conversationId;
                const online = conversation.partner ? onlineUserIds.includes(conversation.partner.id) : false;
                
                return (
                  <Link
                    key={conversation.conversationId}
                    href={`/chat?conversation=${conversation.conversationId}`}
                    className={cn(
                      "group flex items-center gap-3 rounded-2xl p-3 transition-all duration-200",
                      isActive 
                        ? "bg-cyan-400/10 border border-cyan-400/20 shadow-lg shadow-cyan-400/5" 
                        : "hover:bg-white/5 border border-transparent"
                    )}
                  >
                    <div className="relative">
                      <Avatar 
                        src={conversation.type === "dm" ? conversation.partner?.avatar_url : conversation.avatar_url} 
                        name={conversation.type === "dm" ? conversation.partner?.username || "U" : (conversation.name || "G")} 
                        className={cn("h-12 w-12 border-2", isActive ? "border-cyan-400/50" : "border-white/5")}
                      />
                      {conversation.type === "dm" && (
                        <span className={cn(
                          "absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-[#050814]",
                          online ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-slate-600"
                        )} />
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <p className={cn("truncate text-sm font-bold", isActive ? "text-cyan-100" : "text-white")}>
                          {conversation.type === "dm" ? conversation.partner?.username : conversation.name}
                        </p>
                        <span className="text-[10px] text-slate-500 whitespace-nowrap" suppressHydrationWarning>
                          {formatDistanceToNow(new Date(conversation.updatedAt), { addSuffix: false })}
                        </span>
                      </div>
                      <p className={cn("truncate text-xs font-medium", isActive ? "text-cyan-300/80" : "text-slate-400")}>
                        {conversation.lastMessage?.content ?? "Démarrer l'aventure..."}
                      </p>
                    </div>
                    
                    {conversation.unreadCount > 0 && (
                      <div className="h-5 min-w-[20px] rounded-full bg-cyan-400 px-1.5 flex items-center justify-center text-[10px] font-bold text-black border-2 border-[#050814]">
                        {conversation.unreadCount}
                      </div>
                    )}
                  </Link>
                );
              })
            ) : !query && (
              <div className="p-8 text-center bg-white/5 rounded-3xl border border-dashed border-white/10">
                <MessageSquareMore className="h-8 w-8 text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-500">Aucune discussion.</p>
              </div>
            )}
          </div>
        </section>

        {/* Discovery / Global Search Section */}
        {(query || discoveryUsers.length > 0) && (
          <section className="space-y-3 pt-2">
            <div className="px-2 flex items-center gap-2">
              <UserPlus className="h-3 w-3 text-cyan-400" />
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400/80">Découvrir sur SocialKid</p>
            </div>
            
            <div className="grid gap-2">
              {discoveryUsers.slice(0, 5).map((user) => (
                <div
                  key={user.id}
                  className="group flex items-center gap-3 rounded-2xl bg-white/4 p-3 border border-white/5 transition-all hover:bg-cyan-400/5 hover:border-cyan-400/20"
                >
                  <Avatar src={user.avatar_url} name={user.username} className="h-10 w-10" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white">@{user.username}</p>
                    <p className="text-[10px] text-slate-500">Nouveau sur le réseau</p>
                  </div>
                  <Button 
                    size="sm" 
                    variant="outline"
                    disabled={pending}
                    className="h-8 rounded-xl border-cyan-400/30 text-cyan-400 hover:bg-cyan-400 hover:text-black font-bold text-[10px]"
                    onClick={() => startChat(user.id)}
                  >
                    Démarrer
                  </Button>
                </div>
              ))}
              
              {query && discoveryUsers.length === 0 && filteredConversations.length === 0 && (
                <div className="p-8 text-center bg-red-400/5 rounded-3xl border border-dashed border-red-400/20">
                  <p className="text-xs text-red-300/60 font-medium">Aucun résultat pour "{query}"</p>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </GlassCard>
  );
}
