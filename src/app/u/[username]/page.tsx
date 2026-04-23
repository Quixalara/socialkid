import { redirect } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { GlassCard } from "@/components/glass-card";
import { Avatar } from "@/components/ui/avatar";
import { createClient } from "@/lib/supabase/server";
import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createConversationAction } from "@/app/actions";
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
        <GlassCard className="p-8 text-center max-w-md">
          <h1 className="text-2xl font-bold text-white mb-2">Utilisateur introuvable</h1>
          <p className="text-slate-400">Désolé, mais @{params.username} semble ne pas exister sur SocialKid.</p>
        </GlassCard>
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
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <GlassCard className="p-8">
          <div className="space-y-6 text-center">
            <Avatar 
              src={profile.avatar_url} 
              name={profile.username} 
              className="mx-auto h-32 w-32 rounded-[32px] border-4 border-white/10 shadow-emerald-500/20 shadow-2xl" 
            />
            <div>
              <h1 className="text-3xl font-bold text-white tracking-tight">@{profile.username}</h1>
              <p className="mt-4 text-slate-300 leading-relaxed">{profile.bio || "Aucune bio personnalisée."}</p>
            </div>

            {!isMe && (
              <form action={createConversationAction} className="pt-4">
                <input type="hidden" name="partnerId" value={profile.id} />
                <Button className="w-full gap-2 py-6 text-base rounded-[20px]">
                  <MessageSquare className="h-5 w-5" />
                  Envoyer un message
                </Button>
              </form>
            )}

            {isMe && (
              <Button disabled variant="outline" className="w-full border-dashed py-6 rounded-[20px]">
                C'est vous !
              </Button>
            )}
          </div>
        </GlassCard>

        <div className="space-y-6">
          <GlassCard className="p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-cyan-100/70">Flux d'activité</p>
                <h2 className="mt-2 text-2xl font-semibold text-white">Statuts récents</h2>
              </div>
            </div>

            <div className="space-y-4">
              {posts && posts.length > 0 ? (
                posts.map((post) => (
                  <div key={post.id} className="group relative rounded-[28px] border border-white/10 bg-white/5 p-5 transition hover:bg-white/8">
                    <div className="flex items-center justify-between mb-3">
                      <span className="rounded-full bg-cyan-400/20 px-3 py-1 text-[10px] uppercase font-bold text-cyan-200">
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
                <div className="rounded-[28px] border border-dashed border-white/15 bg-white/5 p-12 text-center text-slate-400">
                  Pas de statuts récents pour le moment.
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </main>
  );
}
