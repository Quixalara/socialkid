-- 1. Nettoyage des anciennes politiques pour éviter les conflits
DROP POLICY IF EXISTS "Members can read conversations" ON public.conversations;
DROP POLICY IF EXISTS "Users can create conversations they join" ON public.conversations;
DROP POLICY IF EXISTS "Members can read messages" ON public.messages;
DROP POLICY IF EXISTS "Members can send messages" ON public.messages;

-- 2. Mise à jour des colonnes de Conversations (Sans erreur si déjà là)
DO $$ 
BEGIN 
  BEGIN ALTER TABLE public.conversations ADD COLUMN type text DEFAULT 'dm' CHECK (type IN ('dm', 'group')); EXCEPTION WHEN duplicate_column THEN NULL; END;
  BEGIN ALTER TABLE public.conversations ADD COLUMN name text; EXCEPTION WHEN duplicate_column THEN NULL; END;
  BEGIN ALTER TABLE public.conversations ADD COLUMN avatar_url text; EXCEPTION WHEN duplicate_column THEN NULL; END;
  BEGIN ALTER TABLE public.conversations ADD COLUMN theme text DEFAULT 'default'; EXCEPTION WHEN duplicate_column THEN NULL; END;
END $$;

-- 3. Création des tables vitales
CREATE TABLE IF NOT EXISTS public.conversation_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.message_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  emoji text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(message_id, user_id, emoji)
);

-- 4. Migration intelligente des données legacy (Seulement si les colonnes existent)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='conversations' AND column_name='user_one_id') THEN
        INSERT INTO public.conversation_members (conversation_id, user_id)
        SELECT id, user_one_id FROM public.conversations WHERE user_one_id IS NOT NULL
        ON CONFLICT DO NOTHING;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='conversations' AND column_name='user_two_id') THEN
        INSERT INTO public.conversation_members (conversation_id, user_id)
        SELECT id, user_two_id FROM public.conversations WHERE user_two_id IS NOT NULL
        ON CONFLICT DO NOTHING;
    END IF;
END $$;

-- 5. RLS (Sécurité)
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read Members" ON public.conversation_members FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.conversation_members cm WHERE cm.conversation_id = conversation_id AND cm.user_id = auth.uid()));
CREATE POLICY "Join Convos" ON public.conversation_members FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Read Convos" ON public.conversations FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.conversation_members WHERE conversation_id = id AND user_id = auth.uid()));
CREATE POLICY "Create Convos" ON public.conversations FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Update Convos" ON public.conversations FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.conversation_members WHERE conversation_id = id AND user_id = auth.uid()));

CREATE POLICY "Read Msgs" ON public.messages FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.conversation_members WHERE conversation_id = messages.conversation_id AND user_id = auth.uid()));
CREATE POLICY "Send Msgs" ON public.messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = sender_id AND EXISTS (SELECT 1 FROM public.conversation_members WHERE conversation_id = messages.conversation_id AND user_id = auth.uid()));
CREATE POLICY "Read React" ON public.message_reactions FOR SELECT TO authenticated USING (true);
CREATE POLICY "React" ON public.message_reactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
