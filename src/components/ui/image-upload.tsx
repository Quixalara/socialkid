"use client";

import { useState } from "react";
import { Upload, X, Loader2, ImageIcon, Camera } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { toast } from "@/lib/hooks/use-toast";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  bucket: "avatars" | "attachments";
  onUploadComplete: (url: string) => void;
  className?: string;
  label?: string;
  previewUrl?: string;
}

export function ImageUpload({ bucket, onUploadComplete, className, label, previewUrl }: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const supabase = createClient();

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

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
    <div className={cn("group relative", className)}>
      <label className="relative flex aspect-square w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[40px] border-2 border-dashed border-white/10 bg-white/5 transition-all hover:border-cyan-400/50 hover:bg-white/10 active:scale-95">
        {previewUrl && !isUploading ? (
          <img 
            src={previewUrl} 
            alt="Preview" 
            className="h-full w-full object-cover transition-all group-hover:scale-110 group-hover:opacity-60" 
          />
        ) : null}
        
        <div className={cn(
          "absolute inset-0 flex flex-col items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100",
          (!previewUrl || isUploading) && "opacity-100 bg-transparent"
        )}>
          {isUploading ? (
            <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
          ) : (
            <>
              <Camera className="mb-2 h-8 w-8 text-cyan-400" />
              <span className="px-4 text-center text-[10px] font-bold uppercase tracking-widest text-white">{label || "Changer l'image"}</span>
            </>
          )}
        </div>
        
        <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} disabled={isUploading} />
      </label>
    </div>
  );
}
