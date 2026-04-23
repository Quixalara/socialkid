"use client";

import { useTransition, useState } from "react";
import { updateProfileAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/hooks/use-toast";
import type { AppUser } from "@/lib/types";
import { ImageUpload } from "@/components/ui/image-upload";
import { User, AlignLeft, AtSign, Save } from "lucide-react";
import { motion } from "framer-motion";

export function ProfileForm({ profile }: { profile: AppUser }) {
  const [isPending, startTransition] = useTransition();
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? "");

  async function handleSubmit(formData: FormData) {
    startTransition(async () => {
      try {
        formData.set("avatar_url", avatarUrl);
        await updateProfileAction(formData);
        toast.success("Profil sauvegardé", "Vos informations ont été mises à jour avec succès.");
      } catch (error: any) {
        toast.error("Erreur", error.message || "Impossible de mettre à jour le profil.");
      }
    });
  }

  return (
    <motion.form 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      action={handleSubmit} 
      className="space-y-8"
    >
      <div className="flex flex-col items-center justify-center">
        <ImageUpload 
          bucket="avatars" 
          previewUrl={avatarUrl}
          onUploadComplete={(url) => setAvatarUrl(url)} 
          className="w-40 h-40"
          label="Changer Photo"
        />
        <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.3em] text-cyan-400">Cliquez pour modifier l'image</p>
      </div>

      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-slate-400">
            <AtSign className="h-4 w-4" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Nom d'utilisateur</span>
          </div>
          <Input 
            name="username" 
            defaultValue={profile?.username} 
            placeholder="Ton alias..."
            className="h-12 bg-white/5 border-white/10 rounded-2xl focus:border-cyan-400/50 transition-all text-lg font-medium"
            disabled={isPending}
            required
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 text-slate-400">
            <AlignLeft className="h-4 w-4" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Bio & Vibe</span>
          </div>
          <Textarea 
            name="bio" 
            defaultValue={profile?.bio ?? ""} 
            placeholder="Dis-nous qui tu es en quelques mots..."
            rows={4} 
            className="bg-white/5 border-white/10 rounded-2xl focus:border-cyan-400/50 transition-all resize-none text-base leading-relaxed"
            disabled={isPending} 
          />
        </div>
      </div>

      <Button type="submit" className="w-full h-14 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-2xl shadow-lg shadow-cyan-500/20 active:scale-[0.98] transition-all" disabled={isPending}>
        {isPending ? (
          <span className="flex items-center gap-2">Exploration...</span>
        ) : (
          <span className="flex items-center gap-2">
            <Save className="h-5 w-5" />
            Mettre à jour le profil
          </span>
        )}
      </Button>
    </motion.form>
  );
}
