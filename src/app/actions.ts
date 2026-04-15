"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function normalizeError(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return "Une erreur inattendue est survenue.";
}

export async function signupAction(formData: FormData) {
  try {
    const supabase = await createClient();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const username = String(formData.get("username") ?? "").trim();
    const avatarUrl = String(formData.get("avatar_url") ?? "").trim() || null;

    if (!email || !password || !username) {
      return { error: "Tous les champs requis doivent etre renseignes." };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password
    });

    if (error) {
      return { error: error.message };
    }

    if (data.user) {
      const { error: profileError } = await supabase.from("users").upsert({
        id: data.user.id,
        email,
        username,
        avatar_url: avatarUrl,
        bio: "Disponible pour chatter en mode glass.",
        last_seen_at: new Date().toISOString()
      });

      if (profileError) {
        return { error: profileError.message };
      }
    }
  } catch (error) {
    return { error: normalizeError(error) };
  }

  revalidatePath("/", "layout");
  redirect("/chat");
}

export async function loginAction(formData: FormData) {
  try {
    const supabase = await createClient();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      return { error: error.message };
    }
  } catch (error) {
    return { error: normalizeError(error) };
  }

  revalidatePath("/", "layout");
  redirect("/chat");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/auth");
}

export async function createConversationAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const partnerId = String(formData.get("partnerId") ?? "");
  if (!partnerId || partnerId === user.id) {
    return;
  }

  // Check if a DM already exists between these two
  const { data: existingMember } = await supabase
    .from("conversation_members")
    .select("conversation_id, conversations!inner(type)")
    .eq("user_id", user.id)
    .eq("conversations.type", "dm")
    .filter("conversation_id", "in", (
      await supabase
        .from("conversation_members")
        .select("conversation_id")
        .eq("user_id", partnerId)
    ).data?.map(m => m.conversation_id) || [])
    .maybeSingle();

  if (existingMember?.conversation_id) {
    redirect(`/chat?conversation=${existingMember.conversation_id}`);
  }

  // Create new DM conversation
  const { data: conversation, error: convError } = await supabase
    .from("conversations")
    .insert({
      type: "dm",
      theme: "default"
    })
    .select("id")
    .single();

  if (convError) throw new Error(convError.message);

  // Add both members
  const { error: memberError } = await supabase.from("conversation_members").insert([
    { conversation_id: conversation.id, user_id: user.id },
    { conversation_id: conversation.id, user_id: partnerId }
  ]);

  if (memberError) throw new Error(memberError.message);

  revalidatePath("/chat");
  redirect(`/chat?conversation=${conversation.id}`);
}

export async function createGroupAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth");

  const name = String(formData.get("name") ?? "Nouveau Groupe").trim();
  const selectedUserIds = JSON.parse(String(formData.get("userIds") ?? "[]")) as string[];

  if (selectedUserIds.length === 0) return;

  const { data: conversation, error: convError } = await supabase
    .from("conversations")
    .insert({
      type: "group",
      name,
      theme: "default"
    })
    .select("id")
    .single();

  if (convError) throw new Error(convError.message);

  // Add all members including creator
  const allMembers = Array.from(new Set([user.id, ...selectedUserIds]));
  const { error: memberError } = await supabase.from("conversation_members").insert(
    allMembers.map(uid => ({ conversation_id: conversation.id, user_id: uid }))
  );

  if (memberError) throw new Error(memberError.message);

  revalidatePath("/chat");
  redirect(`/chat?conversation=${conversation.id}`);
}

export async function updateConversationThemeAction(formData: FormData) {
  const supabase = await createClient();
  const conversationId = String(formData.get("conversationId") ?? "");
  const theme = String(formData.get("theme") ?? "default");

  if (!conversationId) return;

  await supabase
    .from("conversations")
    .update({ theme })
    .eq("id", conversationId);

  revalidatePath("/chat");
}

export async function sendMessageAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const conversationId = String(formData.get("conversationId") ?? "");
  const content = String(formData.get("content") ?? "").trim();
  const attachmentUrl = String(formData.get("attachmentUrl") ?? "").trim() || null;
  const attachmentType = String(formData.get("attachmentType") ?? "").trim() || null;

  if (!conversationId || (!content && !attachmentUrl)) {
    return;
  }

  const createdAt = new Date().toISOString();

  const { error } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    sender_id: user.id,
    content,
    attachment_url: attachmentUrl,
    attachment_type: attachmentType,
    status: "sent",
    created_at: createdAt
  });

  if (error) {
    throw new Error(error.message);
  }

  await supabase
    .from("conversations")
    .update({
      last_message_at: createdAt
    })
    .eq("id", conversationId);

  revalidatePath("/chat");
}

export async function addReactionAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) return;

  const messageId = String(formData.get("messageId") ?? "");
  const emoji = String(formData.get("emoji") ?? "");

  if (!messageId || !emoji) return;

  await supabase.from("message_reactions").upsert({
    message_id: messageId,
    user_id: user.id,
    emoji
  });

  revalidatePath("/chat");
}

export async function removeReactionAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) return;

  const messageId = String(formData.get("messageId") ?? "");
  const emoji = String(formData.get("emoji") ?? "");

  await supabase
    .from("message_reactions")
    .delete()
    .eq("message_id", messageId)
    .eq("user_id", user.id)
    .eq("emoji", emoji);

  revalidatePath("/chat");
}

export async function deleteMessageAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) return;

  const messageId = String(formData.get("messageId") ?? "");

  await supabase
    .from("messages")
    .delete()
    .eq("id", messageId)
    .eq("sender_id", user.id);

  revalidatePath("/chat");
}

export async function markConversationSeenAction(conversationId: string) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user || !conversationId) {
    return;
  }

  await supabase
    .from("messages")
    .update({ status: "seen" })
    .eq("conversation_id", conversationId)
    .neq("sender_id", user.id)
    .neq("status", "seen");

  await supabase
    .from("users")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("id", user.id);

  revalidatePath("/chat");
}

export async function updateProfileAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const username = String(formData.get("username") ?? "").trim();
  const avatarUrl = String(formData.get("avatar_url") ?? "").trim() || null;
  const bio = String(formData.get("bio") ?? "").trim() || null;

  await supabase
    .from("users")
    .update({
      username,
      avatar_url: avatarUrl,
      bio
    })
    .eq("id", user.id);

  revalidatePath("/profile");
  revalidatePath("/chat");
}

export async function publishStatusAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const content = String(formData.get("content") ?? "").trim();
  if (!content) {
    return;
  }

  await supabase.from("status_posts").insert({
    user_id: user.id,
    content,
    mood: "live",
    image_url: String(formData.get("image_url") ?? "").trim() || null
  });

  revalidatePath("/chat");
  revalidatePath("/profile");
}
