# SocialKid

Application sociale moderne avec chat temps reel, feed de statuts, authentification Supabase et une interface glassmorphism sombre inspiree d'un dashboard premium.

## Stack

- Next.js App Router
- Tailwind CSS
- Supabase Auth
- Supabase PostgreSQL
- Supabase Realtime

## Installation

1. Installer les dependances:

```bash
npm install
```

2. Copier `.env.example` vers `.env.local` puis renseigner:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

3. Dans Supabase, executer le fichier [supabase/schema.sql](/home/mecknel/Vidéos/socialkid/supabase/schema.sql).

Important pour un demarrage simple en local:

- Active `Email / Password` dans `Authentication > Providers`
- Pour eviter de bloquer la connexion juste apres inscription en phase dev, desactive temporairement `Confirm email`
- Dans `Database > Replication`, verifie que la table `messages` est bien activee pour le realtime si ton projet Supabase l'exige encore via le dashboard

4. Lancer le projet:

```bash
npm run dev
```

## Fonctionnalites

- Inscription, connexion, deconnexion
- Profil utilisateur avec avatar et pseudo
- Conversations 1-a-1
- Messagerie temps reel avec statut `sent` / `seen`
- Indicateur de frappe et presence en ligne
- Feed de statuts type mini reseau social
- Design responsive avec sidebar repliable

## Structure

- `src/app`: routes App Router
- `src/components`: composants UI et metiers
- `src/lib`: clients Supabase, types et helpers
- `supabase/schema.sql`: schema SQL complet et policies
