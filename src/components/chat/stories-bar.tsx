"use client";

import { Avatar } from "@/components/ui/avatar";
import type { StoryWithAuthor } from "@/lib/types";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { publishStoryAction } from "@/app/actions";
import { toast } from "@/lib/hooks/use-toast";

export function StoriesBar({ stories }: { stories: StoryWithAuthor[] }) {
  const [uploading, setUploading] = useState(false);

  // Group stories by author
  const storiesByAuthor = stories.reduce((acc, story) => {
    if (!acc[story.user_id]) {
      acc[story.user_id] = { author: story.author, stories: [] };
    }
    acc[story.user_id].stories.push(story);
    return acc;
  }, {} as Record<string, { author: any; stories: StoryWithAuthor[] }>);

  const authors = Object.values(storiesByAuthor);

  const handleAddStory = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop();
      const path = `stories/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      
      const { error: uploadError } = await supabase.storage.from("attachments").upload(path, file);
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from("attachments").getPublicUrl(path);

      const fd = new FormData();
      fd.set("mediaUrl", publicUrl);
      fd.set("mediaType", "image");
      
      const res = await publishStoryAction(fd);
      if (res?.error) throw new Error(res.error);

      toast.success("Story publiée", "Votre story sera visible pendant 24h.");
    } catch (err: any) {
      toast.error("Erreur story", err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex items-center gap-4 overflow-x-auto pb-4 pt-2 hide-scrollbar px-1">
      <div className="flex flex-col items-center gap-1.5 shrink-0">
        <label className={cn(
          "group relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#2a2f3b] transition hover:border-[#2f6bff]/50 hover:bg-white/5",
          uploading && "animate-pulse pointer-events-none"
        )}>
          <Plus className="h-5 w-5 text-slate-500 transition group-hover:text-[#73a0ff]" />
          <input type="file" className="hidden" accept="image/*" onChange={handleAddStory} />
        </label>
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Toi</span>
      </div>

      {authors.map(({ author, stories }) => (
        <button
          key={author.id}
          className="flex flex-col items-center gap-1.5 shrink-0 animate-fade-in-up transition-transform active:scale-95"
        >
          <div className="relative rounded-full bg-gradient-to-tr from-[#2f6bff] via-[#5c84ff] to-[#7fb0ff] p-[3px]">
            <div className="rounded-full bg-[#232733] p-[2px]">
              <Avatar
                src={author.avatar_url}
                name={author.username}
                className="h-12 w-12 rounded-full border border-black/20"
              />
            </div>
          </div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate max-w-[56px]">
            {author.username}
          </span>
        </button>
      ))}
    </div>
  );
}
