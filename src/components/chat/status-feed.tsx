import { formatDistanceToNow } from "date-fns";
import { Sparkles } from "lucide-react";
import type { StatusPostWithAuthor } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { GlassCard } from "@/components/glass-card";

export function StatusFeed({ posts }: { posts: StatusPostWithAuthor[] }) {
  return (
    <GlassCard className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-200/70">Status feed</p>
          <h2 className="mt-2 text-xl font-semibold text-white">Le pouls de ton reseau</h2>
        </div>
        <div className="rounded-2xl border border-white/15 bg-white/8 p-3 text-cyan-200">
          <Sparkles className="h-5 w-5" />
        </div>
      </div>

      <div className="space-y-4">
        {posts.length ? (
          posts.map((post) => (
            <div
              key={post.id}
              className="rounded-[24px] border border-white/15 bg-white/8 p-4 transition hover:bg-white/10"
            >
              <div className="flex items-start gap-3">
                <Avatar src={post.author.avatar_url} name={post.author.username} className="h-10 w-10" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-white">{post.author.username}</p>
                      <p className="text-xs text-slate-400" suppressHydrationWarning>
                        {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    {post.mood && (
                      <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs text-cyan-100">
                        {post.mood}
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-200">{post.content}</p>
                  {post.image_url && (
                    <div className="mt-3 overflow-hidden rounded-2xl border border-white/10 shadow-lg">
                      <img 
                        src={post.image_url} 
                        alt="Status attachment" 
                        className="max-h-[240px] w-full object-cover transition hover:scale-105"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-[24px] border border-dashed border-white/15 bg-white/5 p-6 text-sm text-slate-400">
            Aucun statut pour le moment. Lance la vibe avec ton premier post.
          </div>
        )}
      </div>
    </GlassCard>
  );
}
