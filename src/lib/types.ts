export type MessageStatus = "sent" | "seen";

export interface AppUser {
  id: string;
  email: string;
  username: string;
  avatar_url: string | null;
  bio: string | null;
  profile_views: number;
  last_seen_at: string | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  type: "dm" | "group";
  name: string | null;
  avatar_url: string | null;
  theme: string;
  created_at: string;
  last_message_at: string;
}

export interface ConversationMember {
  id: string;
  conversation_id: string;
  user_id: string;
  joined_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  attachment_url?: string | null;
  attachment_type?: string | null;
  status: MessageStatus;
  reactions?: MessageReaction[];
  reply_to_id?: string | null;
  reply_to?: Message | null; // For embedded preview
  created_at: string;
}

export interface Story {
  id: string;
  user_id: string;
  media_url: string;
  media_type: "image" | "video";
  caption?: string | null;
  expires_at: string;
  created_at: string;
}

export interface StoryWithAuthor extends Story {
  author: AppUser;
}

export interface MessageReaction {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
}

export interface StatusPost {
  id: string;
  user_id: string;
  content: string;
  mood: string | null;
  image_url?: string | null;
  created_at: string;
}

export interface ConversationPreview {
  conversationId: string;
  type: "dm" | "group";
  name: string | null;
  avatar_url: string | null;
  theme: string;
  partner: AppUser | null; // Null for groups
  members?: AppUser[]; // Only for groups
  lastMessage: Message | null;
  unreadCount: number;
  updatedAt: string;
}

export interface StatusPostWithAuthor extends StatusPost {
  author: AppUser;
}

export interface DashboardData {
  currentUser: AppUser;
  users: AppUser[];
  conversations: ConversationPreview[];
  messages: Message[];
  selectedConversationId: string | null;
  statusPosts: StatusPostWithAuthor[];
  activeStories: StoryWithAuthor[];
}
