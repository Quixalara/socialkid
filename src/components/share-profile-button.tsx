"use client";

import { useState } from "react";
import { Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/hooks/use-toast";

interface ShareProfileButtonProps {
  username: string;
}

export function ShareProfileButton({ username }: ShareProfileButtonProps) {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = async () => {
    const url = `${window.location.origin}/u/${username}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Lien copié !", "Vous pouvez maintenant le partager.");
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error("Échec de la copie", "Impossible d'accéder au presse-papier.");
    }
  };

  return (
    <Button 
      variant="outline" 
      onClick={copyToClipboard}
      className={copied ? "rounded-full border-emerald-500 bg-emerald-500/10 text-emerald-400" : "rounded-full border-white/10 bg-[#2a2f3b]"}
    >
      {copied ? (
        <>
          <Check className="mr-2 h-4 w-4" />
          Lien copié
        </>
      ) : (
        <>
          <Share2 className="mr-2 h-4 w-4" />
          Partager mon profil
        </>
      )}
    </Button>
  );
}
