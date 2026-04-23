"use client";

import { useTransition } from "react";
import { MessageSquare, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { createConversationAction } from "@/app/actions";
import { toast } from "@/lib/hooks/use-toast";

interface MessageUserButtonProps {
  userId: string;
}

export function MessageUserButton({ userId }: MessageUserButtonProps) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleClick = () => {
    const formData = new FormData();
    formData.set("partnerId", userId);
    
    startTransition(async () => {
      const result = await createConversationAction(formData);
      
      if (result?.conversationId) {
        toast.success("Discussion démarrée !");
        router.push(`/chat?conversation=${result.conversationId}`);
      } else if (result?.error) {
        toast.error("Oups", result.error);
      }
    });
  };

  return (
    <Button 
      onClick={handleClick} 
      disabled={isPending}
      className="w-full gap-2 rounded-full py-6 text-base"
    >
      {isPending ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <MessageSquare className="h-5 w-5" />
      )}
      Envoyer un message
    </Button>
  );
}
