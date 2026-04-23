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
        "inline-flex items-center justify-center font-medium transition duration-200 focus:outline-none focus:ring-2 focus:ring-blue-400/50 disabled:cursor-not-allowed disabled:opacity-60",
        // Sizes
        size === "default" && "rounded-[18px] px-4 py-2.5 text-sm",
        size === "sm" && "rounded-[14px] px-3 py-2 text-xs",
        size === "lg" && "rounded-[18px] px-6 py-3 text-base font-semibold",
        size === "icon" && "h-10 w-10 rounded-[16px]",
        
        // Variants
        variant === "primary" &&
          "blue-pill text-white hover:brightness-105",
        variant === "ghost" &&
          "bg-transparent text-slate-300 hover:bg-white/8 hover:text-white",
        variant === "outline" &&
          "border border-white/10 bg-white/6 text-white backdrop-blur-xl hover:bg-white/10",
        
        className
      )}
      {...props}
    />
  );
}
