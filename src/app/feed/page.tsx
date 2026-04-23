import { redirect } from "next/navigation";
import { getFeedData } from "@/lib/data/feed";
import { createClient } from "@/lib/supabase/server";
import { StatusFeed } from "@/components/chat/status-feed";
import { Button } from "@/components/ui/button";
import { publishStatusAction } from "@/app/actions";
import { Rss, Sparkles, Send, Quote } from "lucide-react";
import type { Metadata } from "next";
import { Avatar } from "@/components/ui/avatar";

export const metadata: Metadata = {
  title: "Flux Social | SocialKid",
  description: "Découvrez les derniers statuts et actualités de votre réseau sur SocialKid."
};

export default async function FeedPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/auth");

  const [profileRes, feedRes] = await Promise.all([
    supabase.from("users").select("*").eq("id", user.id).single(),
    getFeedData()
  ]);

  const profile = profileRes.data;
  const { statusPosts } = feedRes;

  return (
    <main className="min-h-screen bg-transparent text-white">
      <div className="mx-auto max-w-[430px] px-4 py-6 lg:max-w-6xl lg:py-10">
        <div className="mb-6 flex items-center justify-between rounded-[28px] bg-[#2f6bff] px-5 py-5 lg:mb-10">
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight lg:text-4xl">
              Flux Social
              <span className="hidden rounded-full border border-white/20 bg-white/12 px-3 py-1 text-xs font-bold uppercase tracking-widest text-white/85 sm:inline-flex">
                Live
              </span>
            </h1>
            <p className="mt-2 text-sm font-medium tracking-wide text-white/75">Le pouls de votre réseau en temps réel.</p>
          </div>
          <div className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-white/12 text-white shadow-2xl">
             <Rss className="h-6 w-6" />
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-8 animate-fade-in-up">
            <div className="glass-surface rounded-[30px] p-6 shadow-2xl">
              <div className="flex items-start gap-4">
                <Avatar 
                   src={profile?.avatar_url} 
                   name={profile?.username ?? "U"}
                   className="h-11 w-11 shrink-0 border border-white/10"
                />
                <form action={publishStatusAction} className="flex-1 space-y-4">
                  <div className="group relative">
                    <div className="pointer-events-none absolute left-4 top-4 text-slate-700 transition-colors group-focus-within:text-[#6ea0ff]/50">
                       <Quote className="h-5 w-5" />
                    </div>
                    <textarea 
                      name="content"
                      required
                      placeholder="Comment se passe l'aventure ?"
                      className="min-h-[120px] w-full resize-none rounded-[24px] border border-white/8 bg-[#2a2f3b] p-4 pl-12 text-sm text-white outline-none transition-all placeholder:text-slate-500 focus:border-[#2f6bff]/50"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-medium text-slate-500">Partagez ce que vous faites, pensez ou aimez.</p>
                    <Button type="submit" className="h-11 rounded-full px-6 text-white">
                      <Send className="h-4 w-4 mr-2" />
                      Publier
                    </Button>
                  </div>
                </form>
              </div>
            </div>

            <StatusFeed posts={statusPosts} />
          </div>

          <aside className="hidden lg:block space-y-8">
            <div className="glass-surface sticky top-24 rounded-[32px] p-8">
              <div className="flex items-center gap-3 mb-6">
                 <div className="rounded-2xl bg-[#2f6bff]/12 p-2.5 text-[#6ea0ff]">
                    <Sparkles className="h-5 w-5" />
                 </div>
                 <h2 className="text-lg font-bold">Suggestions</h2>
              </div>
              
              <div className="space-y-4">
                 <div className="group cursor-help rounded-2xl border border-white/10 bg-white/6 p-4 backdrop-blur-xl transition-colors hover:bg-white/10">
                    <p className="mb-1 text-xs font-bold uppercase tracking-widest text-[#6ea0ff]">Astuce</p>
                    <p className="text-sm text-slate-400 group-hover:text-slate-200 transition-colors">
                      Ajoutez des emojis pour exprimer votre humeur du moment !
                    </p>
                 </div>
                 
                 <div className="rounded-2xl border border-white/10 bg-white/6 p-4 backdrop-blur-xl">
                    <p className="mb-1 text-xs font-bold uppercase tracking-widest text-[#6ea0ff]">Stats Globales</p>
                    <p className="text-sm text-slate-400">
                      Plus de <strong>120</strong> statuts ont été partagés cette semaine.
                    </p>
                 </div>
              </div>

              <div className="mt-10 pt-8 border-t border-white/5">
                 <p className="text-[10px] text-slate-600 font-bold uppercase tracking-[0.3em] text-center">
                   © 2024 SocialKid
                 </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
