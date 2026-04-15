import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Space_Grotesk, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { createClient } from "@/lib/supabase/server";
import { logoutAction } from "@/app/actions";
import { Button } from "@/components/ui/button";

const displayFont = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"]
});

const bodyFont = Plus_Jakarta_Sans({
  variable: "--font-body",
  subsets: ["latin"]
});

export const metadata: Metadata = {
  title: "SocialKid",
  description: "Reseau social premium avec chat temps reel et interface glassmorphism."
};

import { Toaster } from "@/components/ui/toaster";

export default async function RootLayout({
  children
}: Readonly<{
  children: ReactNode;
}>) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  return (
    <html lang="fr">
      <body className={`${displayFont.variable} ${bodyFont.variable} bg-mesh-dark font-[family-name:var(--font-body)]`}>
        <div className="min-h-screen">
          <header className="sticky top-0 z-20 border-b border-white/10 bg-slate-950/30 backdrop-blur-xl">
            <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-4 sm:px-6">
              <Link href="/" className="flex items-center gap-3">
                <div className="rounded-2xl border border-white/20 bg-white/10 px-3 py-2 text-sm font-semibold tracking-[0.3em] text-cyan-100">
                  SK
                </div>
                <div>
                  <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
                    SocialKid
                  </p>
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-400">
                    chat glass realtime
                  </p>
                </div>
              </Link>

              <nav className="flex items-center gap-2 text-sm text-slate-200">
                {user ? (
                  <>
                    <Link href="/chat" className="rounded-full px-3 py-2 transition hover:bg-white/10">
                      Chat
                    </Link>
                    <Link href="/profile" className="rounded-full px-3 py-2 transition hover:bg-white/10">
                      Profil
                    </Link>
                    <form action={logoutAction}>
                      <Button type="submit" variant="outline">
                        Deconnexion
                      </Button>
                    </form>
                  </>
                ) : (
                  <Link href="/auth" className="rounded-full px-3 py-2 transition hover:bg-white/10">
                    Connexion
                  </Link>
                )}
              </nav>
            </div>
          </header>
          {children}
          <Toaster />
        </div>
      </body>
    </html>
  );
}
