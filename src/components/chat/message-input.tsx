"use client";

import { useState, useTransition } from "react";
import { SendHorizontal, Paperclip, Loader2, X } from "lucide-react";
import { sendMessageAction } from "@/app/actions";
import { createClient } from "@/lib/supabase/browser";
import { toast } from "@/lib/hooks/use-toast";
import { cn } from "@/lib/utils";

import type { Message } from "@/lib/types";

interface MessageInputProps {
  conversationId: string;
  onTyping: (typing: boolean) => void;
  replyingTo: Message | null;
  onCancelReply: () => void;
}

export function MessageInput({ conversationId, onTyping, replyingTo, onCancelReply }: MessageInputProps) {
  const [value, setValue] = useState("");
  const [pending, startTransition] = useTransition();
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const canSend = (value.trim().length > 0 || !!imageUrl) && !pending;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Fichier trop volumineux", "Max 5 Mo.");
      return;
    }
    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop();
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("attachments").upload(path, file);
      if (error) throw error;
      const { data: { publicUrl } } = supabase.storage.from("attachments").getPublicUrl(path);
      setImageUrl(publicUrl);
    } catch (err: any) {
      toast.error("Erreur upload", err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = () => {
    if (!canSend) return;
    const fd = new FormData();
    fd.set("conversationId", conversationId);
    fd.set("content", value);
    if (imageUrl) {
      fd.set("attachmentUrl", imageUrl);
      fd.set("attachmentType", "image");
    }
    if (replyingTo) {
      fd.set("replyToId", replyingTo.id);
    }
    startTransition(async () => {
      await sendMessageAction(fd);
      setValue("");
      setImageUrl(null);
      onCancelReply();
      onTyping(false);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="space-y-2">
      {replyingTo && (
        <div className="mb-2 flex animate-fade-in-up items-center justify-between gap-3 rounded-[18px] border border-white/10 bg-white/6 px-4 py-3 backdrop-blur-xl">
          <div className="min-w-0 border-l-2 border-[#2f6bff] pl-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#73a0ff]">Réponse à...</p>
            <p className="truncate text-xs text-slate-400 mt-1">{replyingTo.content || "Image"}</p>
          </div>
          <button 
            onClick={onCancelReply}
            className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {imageUrl && (
        <div className="relative inline-block">
          <img src={imageUrl} alt="Preview" className="h-16 w-auto rounded-xl border border-white/10 object-cover" />
          <button
            onClick={() => setImageUrl(null)}
            className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-slate-900 border border-white/20 flex items-center justify-center hover:bg-red-600 transition"
          >
            <X className="h-3 w-3 text-white" />
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        <label className={cn(
          "relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition",
          uploading
            ? "bg-[#2f6bff]/30 text-[#73a0ff]"
            : "bg-white/6 text-slate-500 backdrop-blur-xl hover:text-[#73a0ff]"
        )}>
          {uploading
            ? <Loader2 className="h-4 w-4 animate-spin" />
            : <Paperclip className="h-4 w-4" />
          }
          <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} disabled={uploading} />
        </label>

        <div className="flex-1 relative">
          <textarea
            value={value}
            onChange={e => {
              setValue(e.target.value);
              onTyping(e.target.value.trim().length > 0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Écrivez un message..."
            rows={1}
            style={{ resize: "none" }}
            className="w-full rounded-full border border-white/10 bg-white/6 px-4 py-3 text-sm leading-relaxed text-white outline-none backdrop-blur-xl transition placeholder:text-slate-500 focus:border-[#2f6bff]/60 focus:bg-white/10"
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={!canSend}
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-95",
            canSend
              ? "blue-pill text-white"
              : "bg-white/6 text-slate-600 backdrop-blur-xl cursor-not-allowed"
          )}
        >
          {pending
            ? <Loader2 className="h-4 w-4 animate-spin" />
            : <SendHorizontal className="h-4 w-4" />
          }
        </button>
      </div>
    </div>
  );
}
