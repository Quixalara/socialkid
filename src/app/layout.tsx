import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Space_Grotesk, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { createClient } from "@/lib/supabase/server";
import { logoutAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/toaster";
import { BottomNav } from "@/components/ui/bottom-nav";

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
  description: "Reseau social premium avec chat temps reel et interface glassmorphism.",
  manifest: "/manifest.json",
  themeColor: "#22d3ee",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "SocialKid"
  }
};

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
    <html lang="fr" className="hide-scrollbar">
      <body className={`${displayFont.variable} ${bodyFont.variable} bg-[#050814] font-[family-name:var(--font-body)] overflow-x-hidden`}>
        <div className="flex min-h-screen flex-col">
          <header className="sticky top-0 z-50 hidden border-b border-white/6 bg-[#20232d]/92 backdrop-blur-xl lg:block">
            <div className="mx-auto flex max-w-[1180px] items-center justify-between px-6 py-4">
              <Link href="/" className="flex items-center gap-3 group">
                <div className="rounded-[16px] bg-[#2f6bff] px-3 py-2 text-sm font-semibold tracking-[0.3em] text-white transition-all group-hover:brightness-110">
                  SK
                </div>
                <div>
                  <p className="font-[family-name:var(--font-display)] text-lg font-bold text-white">
                    SocialKid
                  </p>
                </div>
              </Link>

              <nav className="flex items-center gap-6 text-sm">
                {user ? (
                  <>
                    <Link href="/chat" className="text-slate-400 transition hover:text-white">Chat</Link>
                    <Link href="/feed" className="text-slate-400 transition hover:text-white">Flux</Link>
                    <Link href="/profile" className="text-slate-400 transition hover:text-white">Profil</Link>
                    <form action={logoutAction}>
                      <Button type="submit" variant="ghost" className="text-slate-400 hover:text-white">
                        Déconnexion
                      </Button>
                    </form>
                  </>
                ) : (
                  <Link href="/auth">
                    <Button variant="outline" className="border-white/10">Connexion</Button>
                  </Link>
                )}
              </nav>
            </div>
          </header>

          <main className="flex-1 pb-20 lg:pb-0">
            {children}
          </main>

          {user && <BottomNav />}
          <Toaster />
        </div>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(function(registration) {
                    console.log('Worker registration successful', registration.scope);
                  }, function(err) {
                    console.log('Worker registration failed', err);
                  });
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
