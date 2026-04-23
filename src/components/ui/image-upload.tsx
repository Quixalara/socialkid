"use client";

import { useState } from "react";
import { Camera, Loader2, Check, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { toast } from "@/lib/hooks/use-toast";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  bucket: "avatars" | "attachments";
  onUploadComplete: (url: string) => void;
  className?: string;
  label?: string;
  previewUrl?: string;
  autoSave?: boolean;
}

export function ImageUpload({ 
  bucket, 
  onUploadComplete, 
  className, 
  label, 
  previewUrl,
  autoSave = false 
}: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [status, setStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const supabase = createClient();

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    // Limit to 5MB for better user experience while keeping it reasonable
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Fichier trop volumineux", "La taille maximum est de 5Mo.");
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Type non supporté", "Veuillez choisir une image.");
      return;
    }

    setIsUploading(true);
    setStatus("uploading");
    setUploadProgress(10); // Start progress

    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${Math.random().toString(36).slice(2)}.${fileExt}`;
      const filePath = `${fileName}`;

      setUploadProgress(30);

      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) throw error;

      setUploadProgress(80);

      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      setUploadProgress(100);
      setStatus("success");
      onUploadComplete(publicUrl);
      
      if (!autoSave) {
        toast.success("Image prête !");
      }
      
      // Reset status after a delay
      setTimeout(() => setStatus("idle"), 2000);
      
    } catch (error: any) {
      setStatus("error");
      toast.error("Échec du téléchargement", error.message);
      setTimeout(() => setStatus("idle"), 3000);
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className={cn("group relative", className)}>
      <label className={cn(
        "relative flex aspect-square w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[36px] border transition-all active:scale-95",
        status === "success" ? "border-emerald-500/50 bg-emerald-500/5" : 
        status === "error" ? "border-rose-500/50 bg-rose-500/5" :
        "border-white/10 bg-white/6 backdrop-blur-xl hover:border-[#2f6bff]/50 hover:bg-white/10"
      )}>
        {previewUrl && !isUploading && status !== "error" ? (
          <img 
            src={previewUrl} 
            alt="Preview" 
            className="h-full w-full object-cover transition-all group-hover:scale-110 group-hover:opacity-40" 
          />
        ) : null}
        
        {/* Overlays */}
        <div className={cn(
          "absolute inset-0 flex flex-col items-center justify-center transition-all",
          isUploading || status !== "idle" ? "opacity-100 bg-black/20" : "opacity-0 group-hover:opacity-100 bg-black/40"
        )}>
          {status === "uploading" ? (
            <div className="flex flex-col items-center gap-3">
              <div className="relative flex items-center justify-center">
                <Loader2 className="h-10 w-10 animate-spin text-[#6ea0ff]" />
                <span className="absolute text-[10px] font-bold text-[#6ea0ff]">{uploadProgress}%</span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-white">Téléchargement...</span>
            </div>
          ) : status === "success" ? (
            <div className="flex flex-col items-center gap-2">
              <div className="rounded-full bg-emerald-500 p-2 shadow-lg shadow-emerald-500/20">
                <Check className="h-6 w-6 text-white" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">Terminé !</span>
            </div>
          ) : status === "error" ? (
            <div className="flex flex-col items-center gap-2">
              <AlertCircle className="h-8 w-8 text-rose-500" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-rose-500">Erreur</span>
            </div>
          ) : (
            <>
              <Camera className="mb-2 h-8 w-8 text-[#6ea0ff] transition-transform group-hover:scale-110" />
              <span className="px-4 text-center text-[10px] font-bold uppercase tracking-widest text-white">{label || "Changer l'image"}</span>
            </>
          )}
        </div>
        
        {isUploading && (
          <div className="absolute bottom-0 left-0 h-1 bg-[#2f6bff] transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
        )}
        
        <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} disabled={isUploading} />
      </label>
    </div>
  );
}
