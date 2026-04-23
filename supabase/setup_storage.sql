-- ==========================================
-- SCRIPT DE CRÉATION DES STOCKAGES (BUCKETS)
-- ==========================================

-- 1. Création des seaux (Buckets) s'ils n'existent pas
INSERT INTO storage.buckets (id, name, public) 
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO UPDATE SET public = true;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('attachments', 'attachments', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 2. Nettoyage des anciennes politiques pour éviter les doublons
DROP POLICY IF EXISTS "Avatar upload" ON storage.objects;
DROP POLICY IF EXISTS "Avatar update" ON storage.objects;
DROP POLICY IF EXISTS "Avatar select" ON storage.objects;
DROP POLICY IF EXISTS "Avatar delete" ON storage.objects;

DROP POLICY IF EXISTS "Attachment upload" ON storage.objects;
DROP POLICY IF EXISTS "Attachment select" ON storage.objects;

-- 3. Nouvelles politiques robustes
-- AVATARS
CREATE POLICY "Avatar select" ON storage.objects FOR SELECT TO public USING (bucket_id = 'avatars');
CREATE POLICY "Avatar upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars');
CREATE POLICY "Avatar update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'avatars');
CREATE POLICY "Avatar delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'avatars');

-- ATTACHMENTS (Images dans les chats)
CREATE POLICY "Attachment select" ON storage.objects FOR SELECT TO public USING (bucket_id = 'attachments');
CREATE POLICY "Attachment upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'attachments');
