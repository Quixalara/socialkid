"use client";

import { useState } from "react";
import { Upload, X, Loader2, ImageIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { toast } from "@/lib/hooks/use-toast";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  bucket: "avatars" | "attachments";
  onUploadComplete: (url: string) => void;
  className?: string;
  label?: string;
}

export function ImageUpload({ bucket, onUploadComplete, className, label }: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const supabase = createClient();

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validation
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Fichier trop volumineux", "La taille maximum est de 2Mo.");
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Type non supporté", "Veuillez choisir une image.");
      return;
    }

    setIsUploading(true);
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${Math.random().toString(36).slice(2)}.${fileExt}`;
      const filePath = `${fileName}`;

      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(filePath, file);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      onUploadComplete(publicUrl);
      toast.success("Image téléchargée");
    } catch (error: any) {
      toast.error("Échec du téléchargement", error.message);
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className={cn("relative", className)}>
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-[24px] border border-dashed border-white/20 bg-white/5 p-4 transition hover:bg-white/10">
        {isUploading ? (
          <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
        ) : (
          <>
            <ImageIcon className="mb-2 h-6 w-6 text-slate-400" />
            <span className="text-xs text-slate-400">{label || "Uploader une image"}</span>
          </>
        )}
        <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} disabled={isUploading} />
      </label>
    </div>
  );
}
