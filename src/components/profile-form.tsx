"use client";

import { useTransition } from "react";
import { updateProfileAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/hooks/use-toast";
import type { AppUser } from "@/lib/types";

import { ImageUpload } from "@/components/ui/image-upload";
import { useState } from "react";

export function ProfileForm({ profile }: { profile: AppUser }) {
  const [isPending, startTransition] = useTransition();
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? "");

  async function handleSubmit(formData: FormData) {
    startTransition(async () => {
      try {
        formData.set("avatar_url", avatarUrl);
        await updateProfileAction(formData);
        toast.success("Profil mis à jour", "Vos modifications ont été enregistrées.");
      } catch (error) {
        toast.error("Erreur", "Impossible de mettre à jour le profil.");
      }
    });
  }

  return (
    <form action={handleSubmit} className="mt-6 space-y-4">
      <div className="space-y-3">
        <label className="text-sm text-slate-200">Photo de profil</label>
        <ImageUpload 
          bucket="avatars" 
          onUploadComplete={(url) => setAvatarUrl(url)} 
          label="Changer l'avatar"
        />
        <Input 
          name="avatar_url" 
          placeholder="Ou collez une URL..." 
          value={avatarUrl} 
          onChange={(e) => setAvatarUrl(e.target.value)}
          disabled={isPending} 
        />
      </div>
      <label className="block space-y-2">
        <span className="text-sm text-slate-200">Bio</span>
        <Textarea name="bio" defaultValue={profile?.bio ?? ""} rows={4} disabled={isPending} />
      </label>
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Sauvegarde..." : "Sauvegarder"}
      </Button>
    </form>
  );
}
