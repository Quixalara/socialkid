"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, LockKeyhole, Mail, UserRound } from "lucide-react";
import { loginAction, signupAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlassCard } from "@/components/glass-card";

import { toast } from "@/lib/hooks/use-toast";

export function AuthForm() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [pending, startTransition] = useTransition();

  return (
    <GlassCard className="w-full max-w-md p-8">
      <div className="mb-8 space-y-3">
        <div className="inline-flex rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs uppercase tracking-[0.35em] text-cyan-100">
          SocialKid
        </div>
        <h1 className="text-3xl font-semibold text-white">
          {mode === "login" ? "Connexion futuriste" : "Creer un compte"}
        </h1>
        <p className="text-sm leading-6 text-slate-300">
          Une experience sociale premium avec messagerie en temps reel, profils et status feed.
        </p>
      </div>

      <form
        className="space-y-4"
        action={(formData) => {
          startTransition(async () => {
            try {
              const result =
                mode === "login"
                  ? await loginAction(formData)
                  : await signupAction(formData);

              if (result?.error) {
                toast.error(
                  mode === "login" ? "Erreur de connexion" : "Erreur d'inscription",
                  result.error
                );
              } else {
                toast.success(
                  mode === "login" ? "Bienvenue !" : "Compte créé !",
                  mode === "login" ? "Ravi de vous revoir." : "Explorez SocialKid dès maintenant."
                );
              }
            } catch (error) {
              toast.error("Erreur serveur", "Une erreur inattendue est survenue.");
            }
          });
        }}
      >
        {mode === "signup" && (
          <label className="block space-y-2">
            <span className="text-sm text-slate-200">Nom utilisateur</span>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input name="username" placeholder="@neon-user" className="pl-11" required />
            </div>
          </label>
        )}

        <label className="block space-y-2">
          <span className="text-sm text-slate-200">Email</span>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input type="email" name="email" placeholder="you@example.com" className="pl-11" required />
          </div>
        </label>

        <label className="block space-y-2">
          <span className="text-sm text-slate-200">Mot de passe</span>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input type="password" name="password" placeholder="••••••••" className="pl-11" required />
          </div>
        </label>

        {mode === "signup" && (
          <label className="block space-y-2">
            <span className="text-sm text-slate-200">Avatar URL</span>
            <Input name="avatar_url" placeholder="https://images..." />
          </label>
        )}


        <Button type="submit" className="w-full py-3">
          {pending ? (
            <>
              <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
              Traitement...
            </>
          ) : mode === "login" ? (
            "Se connecter"
          ) : (
            "Creer mon compte"
          )}
        </Button>
      </form>

      <div className="mt-6 flex items-center justify-between gap-4 text-sm text-slate-300">
        <span>
          {mode === "login" ? "Nouveau ici ?" : "Deja un compte ?"}
        </span>
        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
          className="font-medium text-cyan-200 transition hover:text-white"
        >
          {mode === "login" ? "Inscription" : "Connexion"}
        </button>
      </div>
    </GlassCard>
  );
}
