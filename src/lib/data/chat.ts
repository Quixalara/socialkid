import type {
  AppUser,
  ConversationPreview,
  DashboardData,
  Message,
  MessageReaction,
  StatusPostWithAuthor,
  StoryWithAuthor
} from "@/lib/types";
import { createClient } from "@/lib/supabase/server";

export async function getDashboardData(selectedConversationId?: string | null): Promise<DashboardData> {
  const supabase = await createClient();
  const {
    data: { user: authUser }
  } = await supabase.auth.getUser();

  if (!authUser) {
    throw new Error("Utilisateur non authentifie");
  }

  // 1. Fetch current user, all other users, and conversations where the current user is a member
  const [
    { data: currentUser },
    { data: users },
    { data: conversations },
    { data: posts },
    { data: storiesData }
  ] = await Promise.all([
    supabase.from("users").select("*").eq("id", authUser.id).single(),
    supabase.from("users").select("*").neq("id", authUser.id).order("username"),
    supabase
      .from("conversations")
      .select("*, conversation_members!inner(user_id)")
      .eq("conversation_members.user_id", authUser.id)
      .order("last_message_at", { ascending: false }),
    supabase
      .from("status_posts")
      .select("id, user_id, content, mood, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("stories")
      .select("*, users(*)")
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
  ]);

  if (!currentUser) {
    throw new Error("Profil utilisateur introuvable");
  }

  const conversationList = conversations ?? [];
  const relevantConversationIds = conversationList.map(c => c.id);

  // 2. Fetch all members, messages, and reactions for these relevant conversations
  const [{ data: allMembers }, { data: allMessages }, { data: allReactions }] = await Promise.all([
    relevantConversationIds.length
      ? supabase
          .from("conversation_members")
          .select("*, users(*)")
          .in("conversation_id", relevantConversationIds)
      : Promise.resolve({ data: [] }),
    relevantConversationIds.length
      ? supabase
          .from("messages")
          .select("*")
          .in("conversation_id", relevantConversationIds)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
    relevantConversationIds.length
      ? supabase
          .from("message_reactions")
          .select("*")
          .in("message_id", (
            await supabase
              .from("messages")
              .select("id")
              .in("conversation_id", relevantConversationIds)
          ).data?.map(m => m.id) || [])
      : Promise.resolve({ data: [] })
  ]);

  const selectedId =
    selectedConversationId && relevantConversationIds.includes(selectedConversationId)
      ? selectedConversationId
      : relevantConversationIds[0] ?? null;

  const userList = [currentUser as AppUser, ...((users ?? []) as AppUser[])];
  const reactions = (allReactions ?? []) as MessageReaction[];
  const messages = ((allMessages ?? []) as Message[]).map(msg => ({
    ...msg,
    reactions: reactions.filter(r => r.message_id === msg.id)
  }));
  const members = (allMembers ?? []) as any[];

  // 3. Prepare previews
  const previews: ConversationPreview[] = conversationList
    .map((conversation) => {
      const convoyMembers = members
        .filter((m) => m.conversation_id === conversation.id)
        .map((m) => m.users as AppUser);

      let partner: AppUser | null = null;
      if (conversation.type === "dm") {
        partner = convoyMembers.find((m) => m.id !== authUser.id) ?? null;
      }

      const items = messages.filter((message) => message.conversation_id === conversation.id);
      const lastMessage = items.at(-1) ?? null;
      const unreadCount = items.filter(
        (message) =>
          message.sender_id !== authUser.id &&
          message.status !== "seen" &&
          message.conversation_id === conversation.id
      ).length;

      return {
        conversationId: conversation.id,
        type: conversation.type,
        name: conversation.name,
        avatar_url: conversation.avatar_url,
        theme: conversation.theme ?? "default",
        partner,
        members: conversation.type === "group" ? convoyMembers : undefined,
        lastMessage,
        unreadCount,
        updatedAt: conversation.last_message_at
      };
    })
    .filter(Boolean) as ConversationPreview[];

  const postRows = (posts ?? []) as any[];
  
  // 4. Fetch authors for status posts (reuse userList if possible)
  const statusPosts: StatusPostWithAuthor[] = postRows
    .map((post) => {
      const author = userList.find((u) => u.id === post.user_id);
      if (!author) return null;
      return { ...post, author };
    })
    .filter(Boolean) as StatusPostWithAuthor[];

  return {
    currentUser: currentUser as AppUser,
    users: (users ?? []) as AppUser[],
    conversations: previews,
    messages: selectedId
      ? messages.filter((message) => message.conversation_id === selectedId)
      : [],
    selectedConversationId: selectedId,
    statusPosts,
    activeStories: (storiesData || []).map((s: any) => ({
      ...s,
      author: s.users as AppUser
    })) as StoryWithAuthor[]
  };
}
