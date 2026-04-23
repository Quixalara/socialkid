import { createClient } from "@/lib/supabase/server";
import type { AppUser, StatusPostWithAuthor } from "@/lib/types";

export async function getFeedData(): Promise<{ currentUser: AppUser; statusPosts: StatusPostWithAuthor[] }> {
  const supabase = await createClient();
  const {
    data: { user: authUser }
  } = await supabase.auth.getUser();

  if (!authUser) {
    throw new Error("Utilisateur non authentifié");
  }

  const [{ data: currentUser }, { data: posts }, { data: allUsers }] = await Promise.all([
    supabase.from("users").select("*").eq("id", authUser.id).single(),
    supabase
      .from("status_posts")
      .select("id, user_id, content, mood, created_at, image_url")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("users").select("id, username, avatar_url")
  ]);

  if (!currentUser) throw new Error("Profil introuvable");

  const statusPosts: StatusPostWithAuthor[] = (posts ?? [])
    .map((post) => {
      const author = (allUsers ?? []).find((u) => u.id === post.user_id);
      if (!author) return null;
      return { ...post, author } as StatusPostWithAuthor;
    })
    .filter((p): p is StatusPostWithAuthor => p !== null);

  return {
    currentUser: currentUser as AppUser,
    statusPosts
  };
}
