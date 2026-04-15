# Configuration Supabase

## Ce qu'il me faut

Dans ton projet Supabase, recupere seulement ces 2 valeurs:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://ton-projet.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=ta-cle-anon
```

Tu les mets dans `.env.local`.

## Reglages a faire dans Supabase

1. Cree un nouveau projet Supabase
2. Va dans `Authentication > Providers`
3. Active `Email`
4. Active `Email / Password`
5. Pour le dev local, desactive `Confirm email`

## SQL a executer

Ouvre `SQL Editor` puis colle le contenu de [supabase/schema.sql](/home/mecknel/Vidéos/socialkid/supabase/schema.sql:1).

Si tu preferes, voici la version complete a executer:

```sql
create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  username text not null unique,
  avatar_url text,
  bio text,
  last_seen_at timestamptz default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_one_id uuid not null references public.users(id) on delete cascade,
  user_two_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  constraint conversations_not_same_user check (user_one_id <> user_two_id)
);

create unique index if not exists conversations_pair_unique
on public.conversations (
  least(user_one_id, user_two_id),
  greatest(user_one_id, user_two_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.users(id) on delete cascade,
  content text not null,
  status text not null default 'sent' check (status in ('sent', 'seen')),
  created_at timestamptz not null default now()
);

create table if not exists public.status_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  content text not null,
  mood text default 'live',
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_created_idx
on public.messages (conversation_id, created_at);

create index if not exists status_posts_created_idx
on public.status_posts (created_at desc);

alter table public.users enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.status_posts enable row level security;

create policy "Users can read all profiles"
on public.users
for select
to authenticated
using (true);

create policy "Users can insert own profile"
on public.users
for insert
to authenticated
with check (auth.uid() = id);

create policy "Users can update own profile"
on public.users
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "Members can read conversations"
on public.conversations
for select
to authenticated
using (auth.uid() = user_one_id or auth.uid() = user_two_id);

create policy "Users can create conversations they join"
on public.conversations
for insert
to authenticated
with check (auth.uid() = user_one_id or auth.uid() = user_two_id);

create policy "Members can update conversations"
on public.conversations
for update
to authenticated
using (auth.uid() = user_one_id or auth.uid() = user_two_id);

create policy "Members can read messages"
on public.messages
for select
to authenticated
using (
  exists (
    select 1
    from public.conversations c
    where c.id = conversation_id
      and (c.user_one_id = auth.uid() or c.user_two_id = auth.uid())
  )
);

create policy "Members can send messages"
on public.messages
for insert
to authenticated
with check (
  auth.uid() = sender_id
  and exists (
    select 1
    from public.conversations c
    where c.id = conversation_id
      and (c.user_one_id = auth.uid() or c.user_two_id = auth.uid())
  )
);

create policy "Members can update received messages"
on public.messages
for update
to authenticated
using (
  exists (
    select 1
    from public.conversations c
    where c.id = conversation_id
      and (c.user_one_id = auth.uid() or c.user_two_id = auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.conversations c
    where c.id = conversation_id
      and (c.user_one_id = auth.uid() or c.user_two_id = auth.uid())
  )
);

create policy "Authenticated users can read status posts"
on public.status_posts
for select
to authenticated
using (true);

create policy "Users can create own status posts"
on public.status_posts
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update own status posts"
on public.status_posts
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

do $$
begin
  alter publication supabase_realtime add table public.messages;
exception
  when duplicate_object then null;
end $$;
```
