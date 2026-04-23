-- ==========================================
-- SOCIALKID : SETUP COMPLET SUPABASE
-- ==========================================

-- 1. EXTENSIONS
create extension if not exists "pgcrypto";

-- 2. TABLES PRINCIPALES

-- Table Utilisateurs
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  username text not null unique,
  avatar_url text,
  bio text,
  profile_views int not null default 0,
  last_seen_at timestamptz default now(),
  created_at timestamptz not null default now()
);

-- Table Conversations (Supporte DMs et Groupes)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'dm' check (type in ('dm', 'group')),
  name text, -- Pour les groupes
  avatar_url text, -- Pour les groupes
  theme text not null default 'default',
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  -- Colonnes legacy (optionnelles pour compatibilité migration)
  user_one_id uuid references public.users(id) on delete set null,
  user_two_id uuid references public.users(id) on delete set null
);

-- Table Membres des Conversations
create table if not exists public.conversation_members (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  unique(conversation_id, user_id)
);

-- Table Messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.users(id) on delete cascade,
  content text not null,
  attachment_url text,
  attachment_type text,
  status text not null default 'sent' check (status in ('sent', 'seen')),
  reply_to_id uuid references public.messages(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Table Réactions
create table if not exists public.message_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  unique(message_id, user_id, emoji)
);

-- Table Statuts (Feed)
create table if not exists public.status_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  content text not null,
  mood text default 'live',
  image_url text,
  created_at timestamptz not null default now()
);

-- Table Stories (Éphémère 24h)
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  media_url text not null,
  media_type text default 'image',
  caption text,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now()
);

create index if not exists stories_expires_idx on public.stories (expires_at);

-- 3. INDEXES
create index if not exists messages_conversation_created_idx on public.messages (conversation_id, created_at);
create index if not exists status_posts_created_idx on public.status_posts (created_at desc);

-- 4. SECURITÉ (RLS)
alter table public.users enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_reactions enable row level security;
alter table public.status_posts enable row level security;

-- POLITIQUES USERS
create policy "Users can read all profiles" on public.users for select to authenticated using (true);
create policy "Users can insert own profile" on public.users for insert to authenticated with check (auth.uid() = id);
create policy "Users can update own profile" on public.users for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- POLITIQUES CONVERSATIONS & MEMBRES
create policy "Members can read conversation members" on public.conversation_members for select to authenticated using (exists (select 1 from public.conversation_members cm where cm.conversation_id = conversation_id and cm.user_id = auth.uid()));
create policy "Users can join conversations" on public.conversation_members for insert to authenticated with check (auth.uid() = user_id);
create policy "Members can read conversations" on public.conversations for select to authenticated using (exists (select 1 from public.conversation_members where conversation_id = id and user_id = auth.uid()));
create policy "Members can update conversations" on public.conversations for update to authenticated using (exists (select 1 from public.conversation_members where conversation_id = id and user_id = auth.uid()));

-- POLITIQUES MESSAGES & RÉACTIONS
create policy "Members can read messages" on public.messages for select to authenticated using (exists (select 1 from public.conversation_members where conversation_id = messages.conversation_id and user_id = auth.uid()));
create policy "Members can send messages" on public.messages for insert to authenticated with check (auth.uid() = sender_id and exists (select 1 from public.conversation_members where conversation_id = messages.conversation_id and user_id = auth.uid()));
create policy "Users can delete own messages" on public.messages for delete to authenticated using (auth.uid() = sender_id);
create policy "Users can read reactions" on public.message_reactions for select to authenticated using (true);
create policy "Users can react" on public.message_reactions for insert to authenticated with check (exists (select 1 from public.conversation_members cm join public.messages m on m.conversation_id = cm.conversation_id where m.id = message_id and cm.user_id = auth.uid()));
create policy "Users can remove reaction" on public.message_reactions for delete to authenticated using (auth.uid() = user_id);

-- POLITIQUES STATUTS
create policy "Authenticated users can read statuses" on public.status_posts for select to authenticated using (true);
create policy "Users can create own statuses" on public.status_posts for insert to authenticated with check (auth.uid() = user_id);

-- POLITIQUES STORIES
alter table public.stories enable row level security;
create policy "Authenticated users can read active stories" on public.stories for select to authenticated using (expires_at > now());
create policy "Users can post own stories" on public.stories for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can delete own stories" on public.stories for delete to authenticated using (auth.uid() = user_id);

-- 5. STOCKAGE (POLITIQUES)
-- NOTE: CREEZ LES BUCKETS 'avatars' ET 'attachments' DANS LA CONSOLE SUPABASE
create policy "Avatar upload" on storage.objects for insert to authenticated with check (bucket_id = 'avatars');
create policy "Avatar update" on storage.objects for update to authenticated using (bucket_id = 'avatars');
create policy "Avatar select" on storage.objects for select to public using (bucket_id = 'avatars');
create policy "Attachment upload" on storage.objects for insert to authenticated with check (bucket_id = 'attachments');
create policy "Attachment select" on storage.objects for select to public using (bucket_id = 'attachments');

-- 6. TEMPS RÉEL (REALTIME)
do $$
begin
  alter publication supabase_realtime add table public.messages;
  alter publication supabase_realtime add table public.message_reactions;
  alter publication supabase_realtime add table public.status_posts;
exception
  when duplicate_object then null;
end $$;
