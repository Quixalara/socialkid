import { redirect } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { GlassCard } from "@/components/glass-card";
import { Avatar } from "@/components/ui/avatar";
import { ProfileForm } from "@/components/profile-form";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mon Profil | SocialKid",
  description: "Gérez votre profil SocialKid et vos statuts récents."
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
    supabase.from("status_posts").select("*").eq("user_id", user.id).order("created_at", { ascending: false })
  ]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <GlassCard className="p-6">
          <div className="space-y-4 text-center">
            <Avatar src={profile?.avatar_url} name={profile?.username ?? "Profil"} className="mx-auto h-24 w-24 rounded-[28px]" />
            <div>
              <h1 className="text-2xl font-semibold text-white">{profile?.username}</h1>
              <p className="mt-2 text-sm text-slate-300">{profile?.bio ?? "Aucune bio pour le moment."}</p>
            </div>
          </div>

          <ProfileForm profile={profile} />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="mb-6">
            <p className="text-xs uppercase tracking-[0.35em] text-cyan-100/70">Mon activité</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Mes statuts</h2>
          </div>

          <div className="space-y-4">
            {(posts ?? []).length ? (
              posts?.map((post) => (
                <div key={post.id} className="rounded-[24px] border border-white/15 bg-white/8 p-4 transition hover:bg-white/10">
                  <div className="flex items-center justify-between gap-3">
                    <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs text-cyan-100">
                      {post.mood ?? "status"}
                    </span>
                    <span className="text-xs text-slate-400">
                      {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-7 text-slate-200">{post.content}</p>
                </div>
              ))
            ) : (
              <div className="rounded-[24px] border border-dashed border-white/15 bg-white/5 p-6 text-sm text-slate-400">
                Tes statuts s'afficheront ici. Lance toi !
              </div>
            )}
          </div>
        </GlassCard>
      </div>
    </main>
  );
}
