"use client";

import { useState, useTransition } from "react";
import { SendHorizontal } from "lucide-react";
import { sendMessageAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ImageUpload } from "@/components/ui/image-upload";
import { ImagePlus } from "lucide-react";

interface MessageInputProps {
  conversationId: string;
  onTyping: (typing: boolean) => void;
}

export function MessageInput({ conversationId, onTyping }: MessageInputProps) {
  const [value, setValue] = useState("");
  const [pending, startTransition] = useTransition();
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  const handleSubmit = (formData: FormData) => {
    if (!value.trim() && !imageUrl) {
      return;
    }

    formData.set("conversationId", conversationId);
    formData.set("content", value);
    if (imageUrl) {
      formData.set("attachmentUrl", imageUrl);
      formData.set("attachmentType", "image");
    }

    startTransition(async () => {
      await sendMessageAction(formData);
      setValue("");
      setImageUrl(null);
      onTyping(false);
    });
  };

  return (
    <div className="space-y-2">
      {imageUrl && (
        <div className="relative inline-block group">
          <img src={imageUrl} alt="Preview" className="h-20 w-auto rounded-xl border border-white/20 shadow-lg" />
          <button 
             onClick={() => setImageUrl(null)}
             className="absolute -right-2 -top-2 rounded-full bg-slate-950/80 p-1 text-white opacity-0 transition group-hover:opacity-100"
          >
            <ImagePlus className="h-3 w-3 rotate-45" />
          </button>
        </div>
      )}
      <form
        className="flex items-end gap-3"
        action={handleSubmit}
      >
        <div className="flex-1 flex gap-2">
           <ImageUpload
            bucket="attachments"
            onUploadComplete={(url) => setImageUrl(url)}
            className="flex-shrink-0"
            label=""
          />
          <Textarea
            name="content"
            value={value}
            onChange={(event) => {
              const nextValue = event.target.value;
              setValue(nextValue);
              onTyping(Boolean(nextValue.trim()));
            }}
            placeholder="Écris un message futuriste..."
            rows={2}
            className="flex-1 min-h-[64px] resize-none"
          />
        </div>
        <Button type="submit" disabled={pending || (!value.trim() && !imageUrl)} className="h-14 min-w-14 rounded-3xl px-0">
          <SendHorizontal className="h-5 w-5" />
        </Button>
      </form>
    </div>
  );
}
