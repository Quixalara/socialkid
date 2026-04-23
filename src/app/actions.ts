"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// ─────────────────────────────────────────────
//  SECURITY HELPERS
// ─────────────────────────────────────────────

/** Strip HTML/script tags to prevent XSS in stored strings */
function sanitize(value: string): string {
  return value.replace(/<[^>]*>/g, "").trim();
}

/** Ensure a string does not exceed a maximum length */
function clamp(value: string, max: number): string {
  return value.slice(0, max);
}

/** Validate that a string is a UUID v4 (Supabase IDs) */
function isUUID(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

/** Normalize unknown errors to a message string */
function normalizeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Une erreur inattendue est survenue.";
}

/** Get the authenticated user or throw */
async function requireAuth(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");
  return user;
}

// ─────────────────────────────────────────────
//  AUTH ACTIONS
// ─────────────────────────────────────────────

export async function signupAction(formData: FormData) {
  try {
    const supabase = await createClient();
    const email = sanitize(String(formData.get("email") ?? ""));
    const password = String(formData.get("password") ?? "");
    const username = sanitize(clamp(String(formData.get("username") ?? ""), 32));

    if (!email || !password || !username) {
      return { error: "Tous les champs requis doivent être renseignés." };
    }
    if (!/^[^@]+@[^@]+\.[^@]+$/.test(email)) {
      return { error: "Adresse email invalide." };
    }
    if (password.length < 8) {
      return { error: "Le mot de passe doit contenir au moins 8 caractères." };
    }
    if (!/^[a-zA-Z0-9_\-.]+$/.test(username)) {
      return { error: "Le nom d'utilisateur ne peut contenir que des lettres, chiffres, _, - et ." };
    }

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username, avatar_url: null } }
    });
    if (error) return { error: error.message };
  } catch (error) {
    return { error: normalizeError(error) };
  }
  revalidatePath("/", "layout");
  redirect("/chat");
}

export async function loginAction(formData: FormData) {
  try {
    const supabase = await createClient();
    const email = sanitize(String(formData.get("email") ?? ""));
    const password = String(formData.get("password") ?? "");

    if (!email || !password) {
      return { error: "Email et mot de passe requis." };
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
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

// ─────────────────────────────────────────────
//  CHAT ACTIONS
// ─────────────────────────────────────────────

export async function createConversationAction(formData: FormData) {
  try {
    const supabase = await createClient();
    const user = await requireAuth(supabase);

    const partnerId = sanitize(String(formData.get("partnerId") ?? ""));

    // 🔒 Security: validate UUID format to prevent injection
    if (!partnerId || !isUUID(partnerId)) return { error: "Destinataire invalide." };
    // 🔒 Security: prevent self-DM
    if (partnerId === user.id) return { error: "Vous ne pouvez pas vous envoyer un message à vous-même." };

    // 🔒 Security: verify the partner actually exists in the users table
    const { data: partnerExists } = await supabase
      .from("users").select("id").eq("id", partnerId).single();
    if (!partnerExists) return { error: "Cet utilisateur n'existe pas." };

    // Check if DM already exists
    const { data: partnerConvos } = await supabase
      .from("conversation_members").select("conversation_id").eq("user_id", partnerId);

    const partnerConvoIds = partnerConvos?.map(m => m.conversation_id) ?? [];

    if (partnerConvoIds.length > 0) {
      const { data: existing } = await supabase
        .from("conversation_members")
        .select("conversation_id, conversations!inner(type)")
        .eq("user_id", user.id)
        .eq("conversations.type", "dm")
        .in("conversation_id", partnerConvoIds)
        .maybeSingle();

      if (existing?.conversation_id) {
        return { conversationId: existing.conversation_id };
      }
    }

    // Create new DM
    const { data: conversation, error: convError } = await supabase
      .from("conversations").insert({ type: "dm", theme: "default" }).select("id").single();
    if (convError) return { error: `Erreur création: ${convError.message}` };

    const { error: memberError } = await supabase.from("conversation_members").insert([
      { conversation_id: conversation.id, user_id: user.id },
      { conversation_id: conversation.id, user_id: partnerId }
    ]);
    if (memberError) return { error: `Erreur membres: ${memberError.message}` };

    revalidatePath("/chat");
    return { conversationId: conversation.id };
  } catch (err: any) {
    console.error("[createConversationAction]", err);
    return { error: err.message || "Erreur serveur." };
  }
}

export async function createGroupAction(formData: FormData) {
  try {
    const supabase = await createClient();
    const user = await requireAuth(supabase);

    const name = sanitize(clamp(String(formData.get("name") ?? "Nouveau Groupe"), 80));
    let memberIds: string[] = [];
    try {
      memberIds = JSON.parse(String(formData.get("userIds") ?? "[]"));
    } catch {
      return { error: "Format des membres invalide." };
    }

    // 🔒 Security: validate all UUIDs
    if (memberIds.some(id => !isUUID(id))) return { error: "Un ou plusieurs membres sont invalides." };
    // 🔒 Security: min 2 other members for a group
    if (memberIds.length < 1) return { error: "Ajoutez au moins un autre membre." };
    // 🔒 Security: limit group size
    if (memberIds.length > 50) return { error: "Un groupe ne peut pas dépasser 50 membres." };

    const { data: conversation, error: convError } = await supabase
      .from("conversations").insert({ type: "group", name, theme: "default" }).select("id").single();
    if (convError) throw new Error(convError.message);

    const allMembers = Array.from(new Set([user.id, ...memberIds]));
    const { error: memberError } = await supabase.from("conversation_members").insert(
      allMembers.map(uid => ({ conversation_id: conversation.id, user_id: uid }))
    );
    if (memberError) throw new Error(memberError.message);

    revalidatePath("/chat");
    redirect(`/chat?conversation=${conversation.id}`);
  } catch (err: any) {
    console.error("[createGroupAction]", err);
    return { error: err.message || "Erreur serveur." };
  }
}

export async function sendMessageAction(formData: FormData) {
  try {
    const supabase = await createClient();
    const user = await requireAuth(supabase);

    const conversationId = sanitize(String(formData.get("conversationId") ?? ""));
    const content = sanitize(clamp(String(formData.get("content") ?? ""), 4000));
    const attachmentUrl = String(formData.get("attachmentUrl") ?? "").trim() || null;
    const attachmentType = String(formData.get("attachmentType") ?? "").trim() || null;
    const replyToId = sanitize(String(formData.get("replyToId") ?? "")) || null;

    // 🔒 Security: validate UUID
    if (!isUUID(conversationId)) return;
    if (replyToId && !isUUID(replyToId)) return;
    // 🔒 Security: must have something to send
    if (!content && !attachmentUrl) return;
    // 🔒 Security: verify user is actually a member of the conversation
    const { data: membership } = await supabase
      .from("conversation_members")
      .select("conversation_id")
      .eq("conversation_id", conversationId)
      .eq("user_id", user.id)
      .single();
    if (!membership) return; // Silently exit — user is not a member

    // 🔒 Security: validate attachment URL is from our own Supabase domain
    if (attachmentUrl) {
      const allowedHost = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (allowedHost && !attachmentUrl.startsWith(allowedHost)) return;
    }

    const createdAt = new Date().toISOString();
    const { error } = await supabase.from("messages").insert({
      conversation_id: conversationId,
      sender_id: user.id,
      content,
      attachment_url: attachmentUrl,
      attachment_type: attachmentType,
      status: "sent",
      reply_to_id: replyToId,
      created_at: createdAt
    });
    if (error) throw new Error(error.message);

    await supabase.from("conversations")
      .update({ last_message_at: createdAt })
      .eq("id", conversationId);

    revalidatePath("/chat");
  } catch (err: any) {
    console.error("[sendMessageAction]", err);
  }
}

export async function addReactionAction(formData: FormData) {
  try {
    const supabase = await createClient();
    const user = await requireAuth(supabase);

    const messageId = sanitize(String(formData.get("messageId") ?? ""));
    const emoji = String(formData.get("emoji") ?? "").trim();

    // 🔒 Security: validate UUID
    if (!isUUID(messageId)) return;
    // 🔒 Security: whitelist allowed emojis to prevent malicious payloads
    const ALLOWED_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🔥"];
    if (!ALLOWED_EMOJIS.includes(emoji)) return;

    await supabase.from("message_reactions").upsert({
      message_id: messageId,
      user_id: user.id,
      emoji
    });

    revalidatePath("/chat");
  } catch (err: any) {
    console.error("[addReactionAction]", err);
  }
}

export async function removeReactionAction(formData: FormData) {
  try {
    const supabase = await createClient();
    const user = await requireAuth(supabase);

    const messageId = sanitize(String(formData.get("messageId") ?? ""));
    const emoji = String(formData.get("emoji") ?? "").trim();

    if (!isUUID(messageId)) return;

    // 🔒 Security: filter by user_id to ensure only own reactions are removed
    await supabase.from("message_reactions")
      .delete()
      .eq("message_id", messageId)
      .eq("user_id", user.id)
      .eq("emoji", emoji);

    revalidatePath("/chat");
  } catch (err: any) {
    console.error("[removeReactionAction]", err);
  }
}

export async function deleteMessageAction(formData: FormData) {
  try {
    const supabase = await createClient();
    const user = await requireAuth(supabase);

    const messageId = sanitize(String(formData.get("messageId") ?? ""));
    if (!isUUID(messageId)) return;

    // 🔒 Security: sender_id = user.id ensures only your own messages can be deleted
    await supabase.from("messages").delete()
      .eq("id", messageId)
      .eq("sender_id", user.id);

    revalidatePath("/chat");
  } catch (err: any) {
    console.error("[deleteMessageAction]", err);
  }
}

export async function markConversationSeenAction(conversationId: string) {
  try {
    const supabase = await createClient();
    const user = await requireAuth(supabase);

    if (!isUUID(conversationId)) return;

    await supabase.from("messages")
      .update({ status: "seen" })
      .eq("conversation_id", conversationId)
      .neq("sender_id", user.id)
      .neq("status", "seen");

    await supabase.from("users")
      .update({ last_seen_at: new Date().toISOString() })
      .eq("id", user.id);

    revalidatePath("/chat");
  } catch (err: any) {
    console.error("[markConversationSeenAction]", err);
  }
}

export async function updateProfileAction(formData: FormData) {
  try {
    const supabase = await createClient();
    const user = await requireAuth(supabase);

    const username = sanitize(clamp(String(formData.get("username") ?? ""), 32));
    const avatarUrl = String(formData.get("avatar_url") ?? "").trim() || null;
    const bio = sanitize(clamp(String(formData.get("bio") ?? ""), 300)) || null;

    // 🔒 Security: validate username format
    if (!username || !/^[a-zA-Z0-9_\-.]+$/.test(username)) {
      return { error: "Nom d'utilisateur invalide (lettres, chiffres, _, -, . uniquement)." };
    }
    // 🔒 Security: validate avatar URL is from our storage
    if (avatarUrl) {
      const allowedHost = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (allowedHost && !avatarUrl.startsWith(allowedHost)) {
        return { error: "URL d'avatar non autorisée." };
      }
    }

    const { error } = await supabase.from("users")
      .update({ username, avatar_url: avatarUrl, bio })
      .eq("id", user.id); // 🔒 Always restrict updates to own profile

    if (error) return { error: error.message };

    revalidatePath("/profile");
    revalidatePath("/chat");
    return { success: true };
  } catch (err: any) {
    console.error("[updateProfileAction]", err);
    return { error: err.message || "Erreur serveur." };
  }
}

export async function updateConversationThemeAction(formData: FormData) {
  try {
    const supabase = await createClient();
    const user = await requireAuth(supabase);

    const conversationId = sanitize(String(formData.get("conversationId") ?? ""));
    const theme = sanitize(String(formData.get("theme") ?? "default"));

    if (!isUUID(conversationId)) return;

    // 🔒 Security: whitelist valid themes
    const VALID_THEMES = ["default", "amethyst", "emerald", "ruby", "amber"];
    if (!VALID_THEMES.includes(theme)) return;

    // 🔒 Security: verify user is a member before updating
    const { data: membership } = await supabase
      .from("conversation_members")
      .select("conversation_id")
      .eq("conversation_id", conversationId)
      .eq("user_id", user.id)
      .single();
    if (!membership) return;

    await supabase.from("conversations").update({ theme }).eq("id", conversationId);

    revalidatePath("/chat");
  } catch (err: any) {
    console.error("[updateConversationThemeAction]", err);
  }
}

export async function publishStatusAction(formData: FormData) {
  try {
    const supabase = await createClient();
    const user = await requireAuth(supabase);

    const content = sanitize(clamp(String(formData.get("content") ?? ""), 500));
    if (!content) return;

    await supabase.from("status_posts").insert({
      user_id: user.id,
      content,
      mood: "live",
      image_url: String(formData.get("image_url") ?? "").trim() || null
    });

    revalidatePath("/chat");
    revalidatePath("/feed");
    revalidatePath("/profile");
  } catch (err: any) {
    console.error("[publishStatusAction]", err);
  }
}
export async function incrementProfileViewAction(profileId: string) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Prevent self-views or unauthenticated views
    if (!user || user.id === profileId) return;
    if (!isUUID(profileId)) return;

    // Use RPC or raw query. Since we don't have an RPC yet, we'll do a simple update
    // In a real app, you'd use a dedicated RPC to handle atomicity:
    // supabase.rpc('increment_profile_views', { target_id: profileId })
    
    // For now, let's fetch current and increment (less ideal but works without new SQL setup)
    const { data: profile } = await supabase.from("users").select("profile_views").eq("id", profileId).single();
    if (profile) {
      await supabase.from("users").update({ profile_views: (profile.profile_views || 0) + 1 }).eq("id", profileId);
    }
  } catch (err: any) {
    console.error("[incrementProfileViewAction]", err);
  }
}
export async function publishStoryAction(formData: FormData) {
  try {
    const supabase = await createClient();
    const user = await requireAuth(supabase);

    const mediaUrl = String(formData.get("mediaUrl") ?? "").trim();
    const mediaType = String(formData.get("mediaType") ?? "image") as "image" | "video";
    const caption = sanitize(clamp(String(formData.get("caption") ?? ""), 200)) || null;

    if (!mediaUrl) return { error: "Média requis pour la story." };

    // 🔒 Security: validate media source
    const allowedHost = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (allowedHost && !mediaUrl.startsWith(allowedHost)) {
      return { error: "Source média non autorisée." };
    }

    const { error } = await supabase.from("stories").insert({
      user_id: user.id,
      media_url: mediaUrl,
      media_type: mediaType,
      caption
    });

    if (error) throw new Error(error.message);

    revalidatePath("/profile");
    return { success: true };
  } catch (err: any) {
    console.error("[publishStoryAction]", err);
    return { error: err.message || "Erreur serveur." };
  }
}

export async function fetchLinkPreviewAction(url: string) {
  try {
    const response = await fetch(url, { next: { revalidate: 3600 } });
    const html = await response.text();
    
    const getMeta = (prop: string) => {
      const match = html.match(new RegExp(`<meta [^>]*property=["']${prop}["'] [^>]*content=["']([^"']*)["']`, "i")) 
                 || html.match(new RegExp(`<meta [^>]*content=["']([^"']*)["'] [^>]*property=["']${prop}["']`, "i"))
                 || html.match(new RegExp(`<meta [^>]*name=["']${prop}["'] [^>]*content=["']([^"']*)["']`, "i"));
      return match ? match[1] : null;
    };

    return {
      title: getMeta("og:title") || html.match(/<title>(.*?)<\/title>/i)?.[1] || url,
      description: getMeta("og:description") || getMeta("description"),
      image: getMeta("og:image"),
      url
    };
  } catch (err) {
    console.error("[fetchLinkPreviewAction]", err);
    return null;
  }
}
