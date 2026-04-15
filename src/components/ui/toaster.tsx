"use client";

import { CheckCircle2, AlertCircle, Info, X, AlertTriangle } from "lucide-react";
import { useToasts, ToastType } from "@/lib/hooks/use-toast";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Toaster() {
  const { toasts, remove } = useToasts();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "pointer-events-auto flex items-start gap-3 rounded-[24px] border border-white/15 bg-slate-950/80 p-4 backdrop-blur-xl transition-all animate-in slide-in-from-right-4 duration-300",
            "w-[340px] shadow-2xl"
          )}
        >
          <div className={cn("mt-0.5 rounded-full p-1", getIconColor(toast.type))}>
            {getIcon(toast.type)}
          </div>
          <div className="flex-1 space-y-1">
            <p className="text-sm font-semibold text-white">{toast.title}</p>
            {toast.description && (
              <p className="text-xs text-slate-400 leading-relaxed">{toast.description}</p>
            )}
          </div>
          <button
            onClick={() => remove(toast.id)}
            className="rounded-full p-1 text-slate-500 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

function getIcon(type: ToastType) {
  switch (type) {
    case "success":
      return <CheckCircle2 className="h-4 w-4" />;
    case "error":
      return <AlertCircle className="h-4 w-4" />;
    case "warning":
      return <AlertTriangle className="h-4 w-4" />;
    case "info":
    default:
      return <Info className="h-4 w-4" />;
  }
}

function getIconColor(type: ToastType) {
  switch (type) {
    case "success":
      return "text-emerald-400 bg-emerald-400/10";
    case "error":
      return "text-rose-400 bg-rose-400/10";
    case "warning":
      return "text-amber-400 bg-amber-400/10";
    case "info":
    default:
      return "text-cyan-400 bg-cyan-400/10";
  }
}
