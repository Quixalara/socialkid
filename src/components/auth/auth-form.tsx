"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, LockKeyhole, Mail, UserRound, Smile } from "lucide-react";
import { loginAction, signupAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlassCard } from "@/components/glass-card";
import { toast } from "@/lib/hooks/use-toast";

export function AuthForm() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [pending, startTransition] = useTransition();

  return (
    <GlassCard className="w-full max-w-sm rounded-[34px] px-6 py-8 sm:px-8">
      <div className="mb-8 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] bg-[#2f6bff] shadow-[0_16px_30px_rgba(47,107,255,0.35)]">
          <Smile className="h-10 w-10 text-white" />
        </div>
        <h1 className="mt-6 text-[28px] font-semibold text-white">
          {mode === "login" ? "Login to Your Account" : "Create New Account"}
        </h1>
        <p className="mt-2 text-xs leading-6 text-slate-400">
          {mode === "login"
            ? "Connecte-toi pour retrouver tes conversations et ton réseau."
            : "Crée ton compte SocialKid dans une interface fidèle à la référence."}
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
            <span className="text-xs font-medium text-slate-400">Username</span>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <Input name="username" placeholder="@neon-user" className="pl-11" required />
            </div>
          </label>
        )}

        <label className="block space-y-2">
          <span className="text-xs font-medium text-slate-400">Email</span>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input type="email" name="email" placeholder="you@example.com" className="pl-11" required />
          </div>
        </label>

        <label className="block space-y-2">
          <span className="text-xs font-medium text-slate-400">Mot de passe</span>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input type="password" name="password" placeholder="••••••••" className="pl-11" required />
          </div>
        </label>

        <div className="flex items-center justify-between px-1 pt-1 text-[11px] text-slate-500">
          <label className="flex items-center gap-2">
            <input type="checkbox" className="h-3.5 w-3.5 rounded border-white/10 bg-transparent accent-[#2f6bff]" />
            <span>Remember me</span>
          </label>
          <span>{mode === "login" ? "Forgot?" : "Secure sign up"}</span>
        </div>

        <Button type="submit" className="mt-2 h-12 w-full rounded-full text-sm font-semibold">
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

      <div className="mt-6 flex items-center justify-center gap-1 text-xs text-slate-500">
        <span>
          {mode === "login" ? "Don't have an account?" : "Already have an account?"}
        </span>
        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
          className="font-medium text-[#6ea0ff] transition hover:text-white"
        >
          {mode === "login" ? "Sign up" : "Sign in"}
        </button>
      </div>
    </GlassCard>
  );
}
