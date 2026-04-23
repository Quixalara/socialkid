import { redirect } from "next/navigation";
import { ChatShell } from "@/components/chat/chat-shell";
import { getDashboardData } from "@/lib/data/chat";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";

export async function generateMetadata({ 
  searchParams 
}: { 
  searchParams: Promise<{ conversation?: string }> 
}): Promise<Metadata> {
  const params = await searchParams;
  const data = await getDashboardData(params.conversation);
  
  const partner = data.conversations.find((c: any) => c.conversationId === data.selectedConversationId)?.partner;
  
  return {
    title: partner ? `Chat avec ${partner.username} | SocialKid` : "Messages | SocialKid",
    description: partner 
      ? `Discutez en temps réel avec ${partner.username} sur SocialKid.` 
      : "Votre espace de discussion premium SocialKid."
  };
}

export default async function ChatPage({ 
  searchParams 
}: { 
  searchParams: Promise<{ conversation?: string }> 
}) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const params = await searchParams;
  const data = await getDashboardData(params.conversation);

  return (
    <main className="mx-auto w-full max-w-[1600px]">
      <ChatShell initialData={data} />
    </main>
  );
}
