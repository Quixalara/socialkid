import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
}

export function GlassCard({ children, className }: GlassCardProps) {
  return (
    <div
      className={cn(
        "rounded-[28px] border border-white/20 bg-white/10 shadow-glass backdrop-blur-[10px]",
        className
      )}
    >
      {children}
    </div>
  );
}
