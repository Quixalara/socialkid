import { redirect } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { Avatar } from "@/components/ui/avatar";
import { createClient } from "@/lib/supabase/server";
import { Eye, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MessageUserButton } from "@/components/chat/message-user-button";
import { ViewTracker } from "@/components/chat/view-tracker";
import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: { username: string } }): Promise<Metadata> {
  return {
    title: `@${params.username} | SocialKid`,
    description: `Découvrez le profil de ${params.username} sur SocialKid.`
  };
}

export default async function UserProfilePage({ params }: { params: { username: string } }) {
  const supabase = await createClient();
  const {
    data: { user: authUser }
  } = await supabase.auth.getUser();

  // Protect the route: only logged in users can see profiles
  if (!authUser) {
    redirect("/auth");
  }

  const { data: profile, error } = await supabase
    .from("users")
    .select("*")
    .eq("username", params.username)
    .single();

  if (error || !profile) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="max-w-md rounded-[30px] border border-white/8 bg-[#242833] p-8 text-center">
          <h1 className="text-2xl font-bold text-white mb-2">Utilisateur introuvable</h1>
          <p className="text-slate-400">Désolé, mais @{params.username} semble ne pas exister sur SocialKid.</p>
        </div>
      </main>
    );
  }

  const { data: posts } = await supabase
    .from("status_posts")
    .select("*")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(10);

  const isMe = authUser.id === profile.id;

  return (
    <main className="mx-auto max-w-[430px] px-4 py-6 sm:px-6 lg:max-w-6xl lg:py-10">
      <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <div className="glass-surface rounded-[30px] p-8">
          <div className="space-y-6 text-center">
            <Avatar 
              src={profile.avatar_url} 
              name={profile.username} 
              className="mx-auto h-32 w-32 border-4 border-white/10 shadow-2xl" 
            />
            <div>
              <h1 className="text-3xl font-bold text-white tracking-tight">@{profile.username}</h1>
              <p className="mt-4 text-slate-300 leading-relaxed">{profile.bio || "Aucune bio personnalisée."}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-[22px] border border-white/10 bg-white/6 p-3 text-center backdrop-blur-xl">
                <p className="text-xl font-bold text-white">{profile.profile_views || 0}</p>
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  <Eye className="h-3 w-3" />
                  <span>Vues</span>
                </div>
              </div>
              <div className="rounded-[22px] border border-white/10 bg-white/6 p-3 text-center backdrop-blur-xl">
                <p className="text-xl font-bold text-[#6ea0ff]">Actif</p>
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                   <History className="h-3 w-3" />
                   <span>Profil</span>
                </div>
              </div>
            </div>
            
            {!isMe && <ViewTracker profileId={profile.id} />}

            {!isMe && (
              <div className="pt-4">
                <MessageUserButton userId={profile.id} />
              </div>
            )}

            {isMe && (
              <Button disabled variant="outline" className="w-full rounded-full border-dashed py-6">
                C'est vous !
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="glass-surface rounded-[30px] p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-[#6ea0ff]/70">Flux d'activité</p>
                <h2 className="mt-2 text-2xl font-semibold text-white">Statuts récents</h2>
              </div>
            </div>

            <div className="space-y-4">
              {posts && posts.length > 0 ? (
                posts.map((post) => (
                  <div key={post.id} className="group relative rounded-[24px] border border-white/10 bg-white/6 p-5 backdrop-blur-xl transition hover:bg-white/10">
                    <div className="flex items-center justify-between mb-3">
                      <span className="rounded-full bg-[#2f6bff]/15 px-3 py-1 text-[10px] uppercase font-bold text-[#8bb2ff]">
                        {post.mood || "Live"}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-sm leading-7 text-slate-200">{post.content}</p>
                  </div>
                ))
              ) : (
                <div className="rounded-[28px] border border-dashed border-white/15 bg-white/6 p-12 text-center text-slate-400 backdrop-blur-xl">
                  Pas de statuts récents pour le moment.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
