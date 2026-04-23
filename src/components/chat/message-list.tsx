"use client";

import { format } from "date-fns";
import { Check, CheckCheck, Trash2, Smile, MessageCircle } from "lucide-react";
import type { AppUser, Message, MessageReaction } from "@/lib/types";
import { addReactionAction, deleteMessageAction, removeReactionAction } from "@/app/actions";
import { cn } from "@/lib/utils";
import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

interface MessageListProps {
  currentUser: AppUser;
  messages: Message[];
  theme?: string;
  members?: AppUser[];
}

export function MessageList({ currentUser, messages, theme = "default", members = [] }: MessageListProps) {
  const [pending, startTransition] = useTransition();
  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null);

  if (!messages.length) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-8 opacity-50">
        <div className="h-16 w-16 mb-4 rounded-full bg-white/5 border border-dashed border-white/20 flex items-center justify-center">
           <MessageCircle className="h-8 w-8 text-white/40" />
        </div>
        <p className="text-sm">Bip bip, soyez le premier à briser la glace !</p>
      </div>
    );
  }

  const themes: Record<string, string> = {
    default: "bg-gradient-to-br from-cyan-500 to-blue-600 text-white",
    amethyst: "bg-gradient-to-br from-purple-500 to-indigo-600 text-white",
    emerald: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white",
    ruby: "bg-gradient-to-br from-rose-500 to-pink-600 text-white",
    amber: "bg-gradient-to-br from-amber-500 to-orange-600 text-white",
  };

  const activeTheme = themes[theme] || themes.default;
  const isGroup = members.length > 0;
  const emojis = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

  return (
    <div className="flex flex-col gap-4">
      {messages.map((message, index) => {
        const isMe = message.sender_id === currentUser.id;
        const sender = isGroup ? members.find((m) => m.id === message.sender_id) : null;
        const nextMessage = messages[index + 1];
        const prevMessage = messages[index - 1];
        
        const isLastInSequence = !nextMessage || nextMessage.sender_id !== message.sender_id;
        const isFirstInSequence = !prevMessage || prevMessage.sender_id !== message.sender_id;

        const reactionGroups = (message.reactions || []).reduce((acc, r) => {
          acc[r.emoji] = (acc[r.emoji] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        const myReactions = (message.reactions || []).filter(r => r.user_id === currentUser.id).map(r => r.emoji);

        return (
          <div
            key={message.id}
            className={cn(
              "group relative flex flex-col transition-all duration-300",
              isMe ? "items-end" : "items-start",
              isLastInSequence ? "mb-2" : "mb-0.5"
            )}
            onMouseEnter={() => setHoveredMessageId(message.id)}
            onMouseLeave={() => setHoveredMessageId(null)}
          >
            {/* Sender Name in Group */}
            {!isMe && isGroup && sender && isFirstInSequence && (
              <span className="mb-1 ml-10 text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none">
                {sender.username}
              </span>
            )}

            <div className={cn("flex max-w-[85%] items-end gap-2 sm:max-w-[70%]", isMe && "flex-row-reverse")}>
              {/* Avatar for others */}
              {!isMe && (
                <div className="w-8 shrink-0">
                  {isLastInSequence ? (
                    <Avatar 
                      src={sender?.avatar_url} 
                      name={sender?.username || "?"} 
                      className="h-8 w-8 border border-white/10" 
                    />
                  ) : <div className="h-8 w-8" />}
                </div>
              )}

              <div className="relative group">
                <div
                  className={cn(
                    "relative overflow-hidden px-4 py-2.5 text-sm shadow-xl transition-all",
                    isMe
                      ? `${activeTheme} rounded-2xl`
                      : "bg-[#1f2937]/50 border border-white/5 backdrop-blur-md text-white rounded-2xl",
                    isMe && isFirstInSequence && "rounded-tr-sm",
                    isMe && !isFirstInSequence && isLastInSequence && "rounded-tr-sm",
                    !isMe && isFirstInSequence && "rounded-tl-sm",
                    !isMe && !isFirstInSequence && isLastInSequence && "rounded-tl-sm"
                  )}
                >
                  {message.attachment_url && (
                    <div className="mb-2 -mx-2 -mt-1 overflow-hidden rounded-xl">
                      <img src={message.attachment_url} alt="Envoyé" className="max-h-[300px] w-full object-cover" />
                    </div>
                  )}
                  <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
                </div>

                {/* Reactions pill */}
                {Object.keys(reactionGroups).length > 0 && (
                  <div className={cn(
                    "absolute -bottom-2 flex gap-0.5 rounded-full border border-white/10 bg-slate-900/90 p-0.5 shadow-lg",
                    isMe ? "right-2" : "left-2"
                  )}>
                    {Object.entries(reactionGroups).map(([emoji, count]) => (
                      <div key={emoji} className="flex items-center gap-0.5 px-1">
                        <span className="text-xs">{emoji}</span>
                        {count > 1 && <span className="text-[9px] font-bold text-white/60">{count}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons (on hover) */}
              <div className={cn(
                "flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100",
                isMe ? "flex-row-reverse" : "flex-row"
              )}>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7 rounded-full bg-white/5 hover:bg-white/10"
                  onClick={() => {
                    const formData = new FormData();
                    formData.set("messageId", message.id);
                    formData.set("emoji", "❤️");
                    startTransition(() => {
                        if (myReactions.includes("❤️")) {
                          removeReactionAction(formData);
                        } else {
                          addReactionAction(formData);
                        }
                    });
                  }}
                >
                  <Smile className="h-3.5 w-3.5 text-slate-400" />
                </Button>
                {isMe && (
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-7 w-7 rounded-full bg-white/5 hover:bg-rose-500/20 text-slate-500 hover:text-rose-400"
                    onClick={() => {
                      const formData = new FormData();
                      formData.set("messageId", message.id);
                      startTransition(() => deleteMessageAction(formData));
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>

            {/* Seen Status & Time (Last only) */}
            {isLastInSequence && isMe && (
              <div className="mt-1 flex items-center gap-1.5 px-1">
                <span className="text-[9px] font-medium text-slate-500" suppressHydrationWarning>
                  {format(new Date(message.created_at), "HH:mm")}
                </span>
                {message.status === "seen" ? (
                  <CheckCheck className="h-3 w-3 text-cyan-400" />
                ) : (
                  <Check className="h-3 w-3 text-slate-600" />
                )}
              </div>
            )}
            {isLastInSequence && !isMe && (
               <span className="mt-1 px-10 text-[9px] font-medium text-slate-500" suppressHydrationWarning>
                 {format(new Date(message.created_at), "HH:mm")}
               </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
