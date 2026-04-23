import { redirect } from "next/navigation";
import { getFeedData } from "@/lib/data/feed";
import { createClient } from "@/lib/supabase/server";
import { StatusFeed } from "@/components/chat/status-feed";
import { GlassCard } from "@/components/glass-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { publishStatusAction } from "@/app/actions";
import { Rss } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Flux Social | SocialKid",
  description: "Découvrez les derniers statuts et actualités de votre réseau sur SocialKid."
};

export default async function FeedPage() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { statusPosts } = await getFeedData();

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 lg:p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-cyan-400">Communauté</p>
          <h1 className="mt-2 text-3xl font-bold text-white lg:text-4xl">Flux d'actualité</h1>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-cyan-400">
          <Rss className="h-6 w-6" />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <StatusFeed posts={statusPosts} />
        </div>

        <aside className="space-y-6">
          <GlassCard className="sticky top-8 p-6">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-widest text-cyan-400/80">Quoi de neuf ?</h3>
            <form action={publishStatusAction} className="space-y-4">
              <Input
                name="content"
                placeholder="Partagez votre humeur..."
                className="bg-white/5 border-white/10 focus:border-cyan-400 transition-all"
                required
              />
              <Button type="submit" className="w-full bg-cyan-500 hover:bg-cyan-400">
                Publier
              </Button>
            </form>
          </GlassCard>
        </aside>
      </div>
    </main>
  );
}
