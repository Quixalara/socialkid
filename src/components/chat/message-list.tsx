import { format } from "date-fns";
import { Check, CheckCheck, Smile, Trash2 } from "lucide-react";
import type { AppUser, Message, MessageReaction } from "@/lib/types";
import { addReactionAction, deleteMessageAction, removeReactionAction } from "@/app/actions";
import { cn } from "@/lib/utils";

interface MessageListProps {
  currentUser: AppUser;
  messages: Message[];
  theme?: string;
  members?: AppUser[];
}

export function MessageList({ currentUser, messages, theme = "default", members = [] }: MessageListProps) {
  if (!messages.length) {
    return (
      <div className="flex h-full items-center justify-center rounded-[28px] border border-dashed border-white/15 bg-white/5 text-sm text-slate-400">
        Commencez la conversation avec une première bulle.
      </div>
    );
  }

  const themes: Record<string, string> = {
    default: "border-cyan-300/20 bg-cyan-300/12 text-cyan-200",
    amethyst: "border-purple-300/20 bg-purple-300/12 text-purple-200",
    emerald: "border-emerald-300/20 bg-emerald-300/12 text-emerald-200",
    ruby: "border-rose-300/20 bg-rose-300/12 text-rose-200",
    amber: "border-amber-300/20 bg-amber-300/12 text-amber-200",
  };

  const activeTheme = themes[theme] || themes.default;
  const isGroup = members.length > 0;
  const emojis = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

  return (
    <div className="flex flex-col gap-6">
      {messages.map((message) => {
        const isMe = message.sender_id === currentUser.id;
        const sender = isGroup ? members.find((m) => m.id === message.sender_id) : null;
        
        // Group reactions by emoji
        const reactionGroups = (message.reactions || []).reduce((acc, r) => {
          acc[r.emoji] = (acc[r.emoji] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        const myReactions = (message.reactions || []).filter(r => r.user_id === currentUser.id).map(r => r.emoji);

        return (
          <div
            key={message.id}
            className={cn("group flex animate-fadeUp", isMe ? "justify-end" : "justify-start")}
          >
            <div className={cn("relative flex flex-col gap-1", isMe ? "items-end" : "items-start")}>
              {/* Option Menu (Hover) */}
              <div className={cn(
                "absolute -top-8 flex gap-1 rounded-full border border-white/10 bg-slate-900/90 p-1 opacity-0 transition group-hover:opacity-100 z-10",
                isMe ? "right-0" : "left-0"
              )}>
                {emojis.map(e => (
                  <button
                    key={e}
                    onClick={() => {
                      const formData = new FormData();
                      formData.set("messageId", message.id);
                      formData.set("emoji", e);
                      if (myReactions.includes(e)) {
                        removeReactionAction(formData);
                      } else {
                        addReactionAction(formData);
                      }
                    }}
                    className={cn(
                      "rounded-full p-1 text-sm transition hover:scale-125 hover:bg-white/10",
                      myReactions.includes(e) && "bg-white/20"
                    )}
                  >
                    {e}
                  </button>
                ))}
                {isMe && (
                  <button 
                    onClick={() => {
                      const formData = new FormData();
                      formData.set("messageId", message.id);
                      deleteMessageAction(formData);
                    }}
                    className="ml-1 rounded-full p-1 text-rose-400 transition hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div
                className={cn(
                  "max-w-[82%] rounded-[26px] border px-4 py-3 shadow-lg backdrop-blur-md sm:max-w-[70%]",
                  isMe
                    ? `${activeTheme} text-white`
                    : "border-white/15 bg-white/10 text-slate-100"
                )}
              >
                {!isMe && isGroup && sender && (
                  <p className={cn("mb-1 text-[10px] font-bold uppercase tracking-wider", activeTheme.split(" ")[2])}>
                    {sender.username}
                  </p>
                )}
                
                {message.attachment_url && (
                  <div className="mb-2 overflow-hidden rounded-xl border border-white/10">
                    <img src={message.attachment_url} alt="Attachment" className="max-h-[300px] w-full object-cover" />
                  </div>
                )}

                <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
                
                <div className="mt-2 flex items-center justify-end gap-2 text-[11px] text-slate-300/70">
                  <span>{format(new Date(message.created_at), "HH:mm")}</span>
                  {isMe &&
                    (message.status === "seen" ? (
                      <CheckCheck className={cn("h-3.5 w-3.5", activeTheme.split(" ")[2])} />
                    ) : (
                      <Check className="h-3.5 w-3.5 opacity-50" />
                    ))}
                </div>
              </div>

              {/* Reactions display */}
              {Object.keys(reactionGroups).length > 0 && (
                <div className={cn("mt-1 flex flex-wrap gap-1", isMe ? "justify-end" : "justify-start")}>
                  {Object.entries(reactionGroups).map(([emoji, count]) => (
                    <button
                      key={emoji}
                      onClick={() => {
                        const formData = new FormData();
                        formData.set("messageId", message.id);
                        formData.set("emoji", emoji);
                        if (myReactions.includes(emoji)) {
                          removeReactionAction(formData);
                        } else {
                          addReactionAction(formData);
                        }
                      }}
                      className={cn(
                        "flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] transition",
                        myReactions.includes(emoji)
                          ? "border-cyan-300/30 bg-cyan-300/15 text-white"
                          : "border-white/10 bg-white/5 text-slate-300"
                      )}
                    >
                      <span>{emoji}</span>
                      {count > 1 && <span>{count}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
