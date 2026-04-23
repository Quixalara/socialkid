import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "outline";
  size?: "default" | "sm" | "icon" | "lg";
};

export function Button({
  className,
  variant = "primary",
  size = "default",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center font-medium transition duration-300 focus:outline-none focus:ring-2 focus:ring-cyan-300/70 disabled:cursor-not-allowed disabled:opacity-60",
        // Sizes
        size === "default" && "rounded-2xl px-4 py-2 text-sm",
        size === "sm" && "rounded-xl px-3 py-1.5 text-xs",
        size === "lg" && "rounded-2xl px-6 py-3 text-base font-bold",
        size === "icon" && "h-10 w-10 rounded-full",
        
        // Variants
        variant === "primary" &&
          "bg-white/12 text-white shadow-neon backdrop-blur-md hover:bg-white/18",
        variant === "ghost" &&
          "bg-transparent text-slate-200 hover:bg-white/10 hover:text-white",
        variant === "outline" &&
          "border border-white/20 bg-white/5 text-white backdrop-blur-md hover:bg-white/10",
        
        className
      )}
      {...props}
    />
  );
}
