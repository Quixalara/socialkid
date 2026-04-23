-- 1. Mise à jour de la table Conversations
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS type text CHECK (type IN ('dm', 'group')) DEFAULT 'dm';
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS name text;
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS theme text DEFAULT 'default';

-- 2. Création de la table des Membres (pour supporter les groupes)
CREATE TABLE IF NOT EXISTS public.conversation_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(conversation_id, user_id)
);

-- 3. Migration des données existantes (facultatif si base vide)
-- Ceci lie les anciens user_one_id et user_two_id à la nouvelle table des membres
INSERT INTO public.conversation_members (conversation_id, user_id)
SELECT id, user_one_id FROM public.conversations
ON CONFLICT DO NOTHING;

INSERT INTO public.conversation_members (conversation_id, user_id)
SELECT id, user_two_id FROM public.conversations
ON CONFLICT DO NOTHING;

-- 4. Nettoyage de l'ancienne structure (FACULTATIF, garder user_one_id pour compatibilité si besoin, mais mieux de supprimer)
-- ALTER TABLE public.conversations DROP COLUMN IF EXISTS user_one_id;
-- ALTER TABLE public.conversations DROP COLUMN IF EXISTS user_two_id;

-- 5. Création des Réactions de messages
CREATE TABLE IF NOT EXISTS public.message_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  emoji text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(message_id, user_id, emoji)
);

-- 6. Mise à jour de la table Messages (Pièces jointes)
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS attachment_url text;
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS attachment_type text;

-- 7. NOUVELLES POLITIQUES DE SÉCURITÉ (RLS)
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;

-- Politiques Membres
CREATE POLICY "Users can view members of their convos" ON public.conversation_members
FOR SELECT USING (EXISTS (SELECT 1 FROM public.conversation_members cm WHERE cm.conversation_id = conversation_id AND cm.user_id = auth.uid()));

CREATE POLICY "Users can join convos" ON public.conversation_members
FOR INSERT WITH CHECK (true);

-- Politiques Conversations (Basées sur les membres)
DROP POLICY IF EXISTS "Members can read conversations" ON public.conversations;
CREATE POLICY "Members can read conversations" ON public.conversations
FOR SELECT USING (EXISTS (SELECT 1 FROM public.conversation_members WHERE conversation_id = id AND user_id = auth.uid()));

DROP POLICY IF EXISTS "Users can create conversations they join" ON public.conversations;
CREATE POLICY "Users can create conversations" ON public.conversations
FOR INSERT WITH CHECK (true);

-- Politiques Messages (Basées sur les membres)
DROP POLICY IF EXISTS "Members can read messages" ON public.messages;
CREATE POLICY "Members can read messages" ON public.messages
FOR SELECT USING (EXISTS (SELECT 1 FROM public.conversation_members WHERE conversation_id = messages.conversation_id AND user_id = auth.uid()));

DROP POLICY IF EXISTS "Members can send messages" ON public.messages;
CREATE POLICY "Members can send messages" ON public.messages
FOR INSERT WITH CHECK (auth.uid() = sender_id AND EXISTS (SELECT 1 FROM public.conversation_members WHERE conversation_id = messages.conversation_id AND user_id = auth.uid()));

-- Politiques Réactions
CREATE POLICY "Everyone can read reactions" ON public.message_reactions FOR SELECT USING (true);
CREATE POLICY "Users can react" ON public.message_reactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can remove own reaction" ON public.message_reactions FOR DELETE USING (auth.uid() = user_id);
