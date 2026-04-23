import { redirect } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { GlassCard } from "@/components/glass-card";
import { Avatar } from "@/components/ui/avatar";
import { ProfileForm } from "@/components/profile-form";
import { ShareProfileButton } from "@/components/share-profile-button";
import { DownloadCloud, LayoutDashboard, History, Sparkles, Smartphone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mon Profil | SocialKid",
  description: "Gérez votre identité numérique sur SocialKid."
};

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const [{ data: profile }, { data: posts }] = await Promise.all([
    supabase.from("users").select("*").eq("id", user.id).single(),
    supabase.from("status_posts").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5)
  ]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="grid gap-8 lg:grid-cols-[420px_1fr]">
        
        {/* Left Column: Profile Card & Settings */}
        <div className="space-y-8">
          <GlassCard className="p-8 lg:p-10 border-cyan-500/10 shadow-2xl shadow-cyan-500/5">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-cyan-400">Settings</p>
                <h1 className="mt-1 text-2xl font-bold text-white">Mon Profil</h1>
              </div>
              <div className="rounded-2xl bg-cyan-400/10 p-3 text-cyan-400">
                <Sparkles className="h-5 w-5" />
              </div>
            </div>

            <ProfileForm profile={profile} />

            <div className="mt-10 border-t border-white/10 pt-10">
              <div className="flex items-center gap-4 mb-6">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-cyan-400">
                  <Smartphone className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Application</h2>
                  <p className="text-xs text-slate-500">SocialKid sur votre bureau</p>
                </div>
              </div>
              
              <div className="rounded-2xl bg-black/20 p-5 space-y-4 border border-white/5">
                <p className="text-xs text-slate-300 leading-relaxed">
                  SocialKid est une <strong>Progressive Web App</strong>. Installez-la pour un accès instantané :
                </p>
                <ul className="space-y-3 text-[11px]">
                  <li className="flex items-center gap-3 text-white/80">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-400 text-[10px] font-bold text-black">1</span>
                    <strong>Android</strong> : Menu &gt; "Installer"
                  </li>
                  <li className="flex items-center gap-3 text-white/80">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-400 text-[10px] font-bold text-black">2</span>
                    <strong>iPhone</strong> : Share &gt; "Sur l'écran d'accueil"
                  </li>
                </ul>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Right Column: Activity & Preview */}
        <div className="space-y-8">
          {/* Dashboard Header */}
          <GlassCard className="p-8 lg:p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-6">
               <Avatar 
                src={profile?.avatar_url} 
                name={profile?.username ?? "U"} 
                className="h-20 w-20 rounded-[32px] border-2 border-cyan-400/20 shadow-xl" 
               />
               <div>
                 <h2 className="text-3xl font-bold text-white">{profile?.username}</h2>
                 <p className="text-slate-400 mt-1 max-w-sm line-clamp-2">{profile?.bio || "Aucune bio..."}</p>
               </div>
            </div>
            {profile?.username && <ShareProfileButton username={profile.username} />}
          </GlassCard>

          {/* Activity Logs */}
          <GlassCard className="p-8 lg:p-10">
            <div className="mb-8 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <History className="h-5 w-5 text-cyan-400" />
                <h2 className="text-xl font-bold text-white">Activité Récente</h2>
              </div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Top 5 statuts</p>
            </div>

            <div className="grid gap-4">
              {(posts ?? []).length ? (
                posts?.map((post) => (
                  <div key={post.id} className="group relative rounded-3xl border border-white/5 bg-white/4 p-5 transition-all hover:bg-white/8 hover:border-white/10">
                    <div className="flex items-center justify-between mb-3">
                      <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                        {post.mood ?? "vibe"}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium" suppressHydrationWarning>
                        {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-200">{post.content}</p>
                    {post.image_url && (
                      <div className="mt-4 overflow-hidden rounded-2xl border border-white/5">
                        <img src={post.image_url} alt="Status" className="max-h-48 w-full object-cover transition-transform group-hover:scale-105" />
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 px-6 border border-dashed border-white/10 rounded-[40px] bg-white/2">
                   <Sparkles className="h-10 w-10 text-slate-600 mb-4" />
                   <p className="text-sm text-slate-500 font-medium">Aucun statut publié récemment.</p>
                </div>
              )}
            </div>
          </GlassCard>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
             {[
               { label: "Conversations", value: "8", color: "text-cyan-400" },
               { label: "Statuts", value: posts?.length || 0, color: "text-purple-400" },
               { label: "Vues Profil", value: "1.2k", color: "text-emerald-400" },
               { label: "Réactions", value: "432", color: "text-rose-400" }
             ].map((stat, i) => (
               <GlassCard key={i} className="p-6 text-center border-none">
                 <p className="text-2xl font-bold text-white">{stat.value}</p>
                 <p className={cn("text-[10px] font-bold uppercase tracking-widest mt-1", stat.color)}>{stat.label}</p>
               </GlassCard>
             ))}
          </div>
        </div>
      </div>
    </main>
  );
}

import { cn } from "@/lib/utils";
