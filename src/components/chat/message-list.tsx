"use client";

import { format } from "date-fns";
import { Check, CheckCheck, Trash2, Smile, Reply } from "lucide-react";
import type { AppUser, Message } from "@/lib/types";
import { addReactionAction, deleteMessageAction, removeReactionAction, fetchLinkPreviewAction } from "@/app/actions";
import { cn } from "@/lib/utils";
import { useState, useTransition, useEffect } from "react";
import { Avatar } from "@/components/ui/avatar";
import { ExternalLink } from "lucide-react";

interface MessageListProps {
  currentUser: AppUser;
  messages: Message[];
  theme?: string;
  members?: AppUser[];
  onReply: (message: Message) => void;
}

const EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

const THEMES: Record<string, string> = {
  default: "bg-[#2f6bff] text-white",
  amethyst: "bg-[#6a63ff] text-white",
  emerald: "bg-emerald-600 text-white",
  ruby: "bg-rose-600 text-white",
  amber: "bg-amber-500 text-white",
};

export function MessageList({ currentUser, messages, theme = "default", members = [], onReply }: MessageListProps) {
  const [pending, startTransition] = useTransition();
  const [emojiPickerFor, setEmojiPickerFor] = useState<string | null>(null);
  const [previews, setPreviews] = useState<Record<string, any>>({});

  useEffect(() => {
    // Basic URL detection
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    messages.forEach(async (msg) => {
      const urls = msg.content.match(urlRegex);
      if (urls && urls[0] && !previews[urls[0]]) {
        const data = await fetchLinkPreviewAction(urls[0]);
        if (data) {
          setPreviews(prev => ({ ...prev, [urls[0]]: data }));
        }
      }
    });
  }, [messages]);

  const activeTheme = THEMES[theme] || THEMES.default;
  const isGroup = members.length > 0;

  if (!messages.length) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center opacity-50">
        <div className="h-12 w-12 rounded-2xl bg-white/5 border border-dashed border-white/15 flex items-center justify-center mb-3">
          <Smile className="h-6 w-6 text-slate-500" />
        </div>
        <p className="text-sm text-slate-500">Soyez le premier à écrire !</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {messages.map((msg, index) => {
        const isMe = msg.sender_id === currentUser.id;
        const sender = isGroup ? members.find(m => m.id === msg.sender_id) : null;
        const next = messages[index + 1];
        const prev = messages[index - 1];
        const isFirst = !prev || prev.sender_id !== msg.sender_id;
        const isLast = !next || next.sender_id !== msg.sender_id;

        const reactionGroups = (msg.reactions || []).reduce((acc, r) => {
          acc[r.emoji] = (acc[r.emoji] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        const myReactions = (msg.reactions || [])
          .filter(r => r.user_id === currentUser.id)
          .map(r => r.emoji);

        const toggleReaction = (emoji: string) => {
          const fd = new FormData();
          fd.set("messageId", msg.id);
          fd.set("emoji", emoji);
          startTransition(() =>
            myReactions.includes(emoji) ? removeReactionAction(fd) : addReactionAction(fd)
          );
          setEmojiPickerFor(null);
        };

        const deleteMsg = () => {
          const fd = new FormData();
          fd.set("messageId", msg.id);
          startTransition(() => deleteMessageAction(fd));
        };

        return (
          <div
            key={msg.id}
            className={cn(
              "group flex flex-col",
              isMe ? "items-end" : "items-start",
              isLast ? "mb-1" : "mb-0"
            )}
          >
            {/* Sender name (group, first in sequence) */}
            {!isMe && isGroup && sender && isFirst && (
              <span className="ml-10 mb-0.5 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                {sender.username}
              </span>
            )}

              <div className={cn("flex items-end gap-2 max-w-[75%] sm:max-w-[65%]", isMe && "flex-row-reverse")}>
              {!isMe && (
                <div className="w-8 shrink-0">
                  {isLast ? (
                    <Avatar
                      src={sender?.avatar_url}
                      name={sender?.username || "?"}
                      className="h-8 w-8 border border-white/10"
                    />
                  ) : <div className="h-8 w-8" />}
                </div>
              )}

              {/* Bubble + actions */}
              <div className="relative flex flex-col">
                <div className={cn(
                  "relative px-4 py-3 text-sm shadow-sm",
                  isMe
                    ? cn(activeTheme, "rounded-[18px]", isFirst ? "rounded-tr-md" : "", isLast && !isFirst ? "rounded-tr-md" : "")
                    : cn("rounded-[18px] border border-white/10 bg-white/6 text-slate-100 backdrop-blur-xl", isFirst ? "rounded-tl-md" : "", isLast && !isFirst ? "rounded-tl-md" : "")
                )}>
                  {msg.reply_to_id && (
                    <div className="mb-2 cursor-pointer rounded-lg border-l-2 border-white/20 bg-black/20 px-2.5 py-1.5 opacity-80 transition hover:bg-black/30">
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Réponse</p>
                      <p className="line-clamp-1 text-[11px] mt-0.5">
                        {messages.find(m => m.id === msg.reply_to_id)?.content || "Message supprimé"}
                      </p>
                    </div>
                  )}

                  {msg.attachment_url && (
                    <div className="mb-2 -mx-1 overflow-hidden rounded-xl">
                      <img src={msg.attachment_url} alt="Pièce jointe" className="max-h-60 w-full object-cover" />
                    </div>
                  )}
                  {msg.content && <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>}

                  {msg.content.match(/(https?:\/\/[^\s]+)/) && previews[msg.content.match(/(https?:\/\/[^\s]+)/)![0]] && (
                    <a 
                      href={previews[msg.content.match(/(https?:\/\/[^\s]+)/)![0]].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group mt-3 block overflow-hidden rounded-xl border border-white/5 bg-black/20 transition hover:bg-black/30"
                    >
                      {previews[msg.content.match(/(https?:\/\/[^\s]+)/)![0]].image && (
                        <img 
                          src={previews[msg.content.match(/(https?:\/\/[^\s]+)/)![0]].image} 
                          alt="Link preview" 
                          className="h-32 w-full object-cover opacity-80 group-hover:opacity-100 transition"
                        />
                      )}
                      <div className="p-3">
                        <h4 className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                          {previews[msg.content.match(/(https?:\/\/[^\s]+)/)![0]].title}
                          <ExternalLink className="h-3 w-3 opacity-50" />
                        </h4>
                        {previews[msg.content.match(/(https?:\/\/[^\s]+)/)![0]].description && (
                          <p className="text-[10px] text-slate-400 line-clamp-2 mt-1">
                            {previews[msg.content.match(/(https?:\/\/[^\s]+)/)![0]].description}
                          </p>
                        )}
                      </div>
                    </a>
                  )}

                  {Object.keys(reactionGroups).length > 0 && (
                    <div className={cn(
                      "absolute -bottom-3 z-10 flex gap-0.5 rounded-full border border-white/10 bg-[rgba(31,35,45,0.72)] px-1 py-0.5 shadow-lg backdrop-blur-xl",
                      isMe ? "right-1" : "left-1"
                    )}>
                      {Object.entries(reactionGroups).map(([emoji, count]) => (
                        <button
                          key={emoji}
                          onClick={() => toggleReaction(emoji)}
                          className="flex items-center gap-0.5 hover:scale-110 transition-transform"
                        >
                          <span className="text-xs leading-none">{emoji}</span>
                          {count > 1 && <span className="text-[9px] text-slate-400 font-bold">{count}</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className={cn(
                  "absolute top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity",
                  isMe ? "right-full mr-2" : "left-full ml-2"
                )}>
                  <button
                    onClick={() => onReply(msg)}
                    className="flex h-7 w-7 items-center justify-center rounded-xl border border-white/10 bg-[rgba(31,35,45,0.72)] text-slate-400 backdrop-blur-xl transition hover:bg-white/10 hover:text-white"
                    title="Répondre"
                  >
                    <Reply className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setEmojiPickerFor(emojiPickerFor === msg.id ? null : msg.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-xl border border-white/10 bg-[rgba(31,35,45,0.72)] text-slate-400 backdrop-blur-xl transition hover:bg-white/10 hover:text-white"
                  >
                    <Smile className="h-3.5 w-3.5" />
                  </button>
                  {isMe && (
                    <button
                      onClick={deleteMsg}
                      className="flex h-7 w-7 items-center justify-center rounded-xl border border-white/10 bg-[rgba(31,35,45,0.72)] text-slate-500 backdrop-blur-xl transition hover:border-red-500/30 hover:bg-red-500/20 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {emojiPickerFor === msg.id && (
                  <div className={cn(
                    "absolute -top-10 z-20 flex gap-1 rounded-2xl border border-white/10 bg-[rgba(31,35,45,0.74)] px-2 py-1.5 shadow-xl backdrop-blur-xl",
                    isMe ? "right-0" : "left-0"
                  )}>
                    {EMOJIS.map(e => (
                      <button
                        key={e}
                        onClick={() => toggleReaction(e)}
                        className={cn(
                          "text-base hover:scale-125 transition-transform leading-none",
                          myReactions.includes(e) && "opacity-50"
                        )}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {isLast && (
              <div className={cn("flex items-center gap-1 mt-1 px-1", isMe ? "flex-row-reverse" : "ml-10")}>
                <span className="text-[10px] text-slate-600" suppressHydrationWarning>
                  {format(new Date(msg.created_at), "HH:mm")}
                </span>
                {isMe && (
                  msg.status === "seen"
                    ? <CheckCheck className="h-3 w-3 text-[#73a0ff]" />
                    : <Check className="h-3 w-3 text-slate-600" />
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
