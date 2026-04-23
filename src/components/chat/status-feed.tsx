"use client";

import { formatDistanceToNow } from "date-fns";
import { Sparkles, MessageSquare, Heart, Share2 } from "lucide-react";
import type { StatusPostWithAuthor } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

export function StatusFeed({ posts }: { posts: StatusPostWithAuthor[] }) {
  const router = useRouter();

  return (
    <div className="space-y-6">
      {posts.length ? (
        posts.map((post) => (
          <div
            key={post.id}
            className="glass-surface group relative rounded-[30px] p-6 transition-all hover:border-white/10 hover:shadow-2xl hover:shadow-black/40 lg:p-8"
          >
            <div className="flex items-start gap-4">
              <button 
                onClick={() => router.push(`/u/${post.author.username}`)}
                className="transition-transform active:scale-95 shrink-0"
              >
                <Avatar 
                  src={post.author.avatar_url} 
                  name={post.author.username} 
                  className="h-12 w-12 border border-white/10"
                />
              </button>
              
              <div className="min-w-0 flex-1">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <button 
                      onClick={() => router.push(`/u/${post.author.username}`)}
                      className="text-base font-bold text-white hover:text-cyan-400 transition-colors"
                    >
                      {post.author.username}
                    </button>
                    <span className="text-[10px] text-slate-500 font-medium uppercase tracking-widest" suppressHydrationWarning>
                      {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  
                  {post.mood && (
                    <div className="flex items-center gap-1.5 self-start">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#6ea0ff] animate-pulse" />
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6ea0ff]/90">
                        {post.mood}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4">
                  <p className="text-sm leading-relaxed text-slate-300 whitespace-pre-wrap">{post.content}</p>
                </div>

                {post.image_url && (
                  <div className="mt-6 overflow-hidden rounded-[26px] border border-white/5 shadow-2xl">
                    <img 
                      src={post.image_url} 
                      alt="Status" 
                      className="max-h-[500px] w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                )}

                <div className="mt-6 flex items-center gap-6 border-t border-white/5 pt-4">
                  <button className="flex items-center gap-2 text-slate-500 hover:text-rose-400 transition-colors group/stat">
                    <div className="rounded-xl bg-white/6 p-2 backdrop-blur-xl transition-colors group-hover/stat:bg-rose-400/10">
                      <Heart className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-bold font-mono">0</span>
                  </button>
                  <button className="flex items-center gap-2 text-slate-500 hover:text-cyan-400 transition-colors group/stat">
                    <div className="rounded-xl bg-white/6 p-2 backdrop-blur-xl transition-colors group-hover/stat:bg-cyan-400/10">
                      <MessageSquare className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-bold font-mono">0</span>
                  </button>
                  <button className="ml-auto flex items-center gap-2 text-slate-500 hover:text-white transition-colors">
                    <Share2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))
      ) : (
        <div className="flex flex-col items-center justify-center rounded-[34px] border border-dashed border-white/10 bg-white/6 px-8 py-20 text-center backdrop-blur-xl">
          <div className="mb-4 rounded-3xl bg-[#2f6bff]/10 p-4">
             <Sparkles className="h-8 w-8 text-[#6ea0ff]" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Le réseau est calme...</h3>
          <p className="text-sm text-slate-500 max-w-xs">Soyez celui qui réveille SocialKid ! Partagez votre humeur dès maintenant.</p>
        </div>
      )}
    </div>
  );
}
