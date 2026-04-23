import { redirect } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { ProfileForm } from "@/components/profile-form";
import { ShareProfileButton } from "@/components/share-profile-button";
import { Avatar } from "@/components/ui/avatar";
import { createClient } from "@/lib/supabase/server";
import { MessageSquare, Settings, Heart, History, Sparkles, Smile, Eye, FileText } from "lucide-react";
import type { Metadata } from "next";
import type { 
  DashboardData,
  Message,
  MessageReaction,
  StatusPostWithAuthor,
  StoryWithAuthor
} from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Mon Profil | SocialKid",
  description: "Gérez votre identité numérique sur SocialKid."
};

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/auth");

  // Fetch profile + posts + real stats in parallel
  const [
    { data: profile },
    { data: posts },
    { count: conversationCount },
    { count: reactionsReceived }
  ] = await Promise.all([
    supabase.from("users").select("*").eq("id", user.id).single(),
    supabase.from("status_posts").select("*").eq("user_id", user.id)
      .order("created_at", { ascending: false }).limit(5),
    // Count of conversations the user is member of
    supabase.from("conversation_members").select("*", { count: "exact", head: true }).eq("user_id", user.id),
    // Count of reactions received on own messages
    supabase.from("message_reactions")
      .select("messages!inner(sender_id)", { count: "exact", head: true })
      .eq("messages.sender_id", user.id)
  ]);

  const stats = [
    { icon: MessageSquare, label: "Conversations", value: conversationCount ?? 0, color: "text-indigo-400", bg: "bg-indigo-500/10 border-indigo-500/20" },
    { icon: FileText, label: "Statuts", value: posts?.length ?? 0, color: "text-cyan-400", bg: "bg-cyan-500/10 border-cyan-500/20" },
    { icon: Heart, label: "Réactions", value: reactionsReceived ?? 0, color: "text-rose-400", bg: "bg-rose-500/10 border-rose-500/20" },
    { icon: Eye, label: "Vues Profil", value: profile?.profile_views ?? 0, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
  ];

  return (
    <main className="min-h-screen bg-transparent text-white">
      <div className="mx-auto max-w-[430px] px-4 py-6 lg:max-w-5xl lg:py-10">
        <div className="glass-surface mb-6 flex flex-col items-start gap-6 rounded-[30px] p-6 sm:flex-row sm:items-center lg:p-8">
          <Avatar
            src={profile?.avatar_url}
            name={profile?.username ?? "U"}
            className="h-20 w-20 border-2 border-white/10 shadow-2xl lg:h-24 lg:w-24"
          />
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl lg:text-3xl font-bold text-white truncate">@{profile?.username}</h1>
            <p className="text-slate-400 mt-1 text-sm leading-relaxed max-w-md">{profile?.bio || "Aucune bio pour l'instant."}</p>
          </div>
          {profile?.username && <ShareProfileButton username={profile.username} />}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {stats.map((s) => (
            <div key={s.label} className={cn("flex flex-col gap-2 rounded-[22px] border p-4", s.bg)}>
              <s.icon className={cn("h-5 w-5", s.color)} />
              <p className="text-xl font-bold text-white leading-none">{s.value}</p>
              <p className="text-[11px] text-slate-500 font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="glass-surface space-y-4 rounded-[30px] p-6 lg:p-8">
            <h2 className="text-base font-bold text-white">Activité récente</h2>
            {(posts ?? []).length ? (
              posts!.map((post) => (
                <div key={post.id} className="rounded-[22px] border border-white/10 bg-white/6 p-4 backdrop-blur-xl transition hover:bg-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded-full px-2 py-0.5">
                      {post.mood ?? "live"}
                    </span>
                    <span className="text-[10px] text-slate-600" suppressHydrationWarning>
                      {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">{post.content}</p>
                  {post.image_url && (
                    <img src={post.image_url} alt="" className="mt-3 rounded-xl w-full max-h-40 object-cover" />
                  )}
                </div>
              ))
            ) : (
              <div className="py-10 text-center border border-dashed border-white/10 rounded-2xl">
                <p className="text-sm text-slate-600">Aucun statut publié.</p>
              </div>
            )}
          </div>

          <div className="glass-surface rounded-[30px] p-6 lg:p-8">
            <h2 className="text-base font-bold text-white mb-6">Modifier le profil</h2>
            <ProfileForm profile={profile} />
          </div>
        </div>
      </div>
    </main>
  );
}
