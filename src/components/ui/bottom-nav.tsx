"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, Rss, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

export function BottomNav() {
  const pathname = usePathname();

  const tabs = [
    { name: "Chat", icon: MessageCircle, href: "/chat" },
    { name: "Flux", icon: Rss, href: "/feed" },
    { name: "Profil", icon: User, href: "/profile" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 mx-auto flex max-w-[430px] items-center justify-around border-t border-white/10 bg-[rgba(36,40,51,0.65)] px-4 py-3 backdrop-blur-2xl md:hidden safe-bottom">
      {tabs.map((tab) => {
        const isActive = pathname === tab.href;
        return (
          <Link
            key={tab.name}
            href={tab.href}
            className={cn(
              "relative flex flex-col items-center gap-1 transition-colors duration-300",
              isActive ? "text-white" : "text-slate-500"
            )}
          >
            {isActive && (
              <motion.div
                layoutId="activeTab"
                className="absolute -top-3 h-1 w-8 rounded-full bg-[#2f6bff]"
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              />
            )}
            <tab.icon className={cn("h-6 w-6", isActive && "scale-110")} />
            <span className="text-[10px] font-medium uppercase tracking-wider">{tab.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
