"use client";

import { create } from "zustand";

export type ToastType = "success" | "error" | "info" | "warning";

interface Toast {
  id: string;
  title: string;
  description?: string;
  type: ToastType;
}

interface ToastStore {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, "id">) => void;
  removeToast: (id: string) => void;
}

// Simple store implementation without external dependency if possible, 
// but since I don't have zustand in package.json, I'll use a custom state or native React.
// Wait, I should check if I can use a simple event emitter or just a custom hook with a global state.

type ToastListener = (toasts: Toast[]) => void;
let toasts: Toast[] = [];
const listeners = new Set<ToastListener>();

const emit = () => {
  listeners.forEach((listener) => listener(toasts));
};

export const toast = {
  success: (title: string, description?: string) => add("success", title, description),
  error: (title: string, description?: string) => add("error", title, description),
  info: (title: string, description?: string) => add("info", title, description),
  warning: (title: string, description?: string) => add("warning", title, description),
};

const add = (type: ToastType, title: string, description?: string) => {
  const id = Math.random().toString(36).slice(2, 9);
  toasts = [...toasts, { id, title, description, type }];
  emit();
  setTimeout(() => {
    remove(id);
  }, 5000);
};

const remove = (id: string) => {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
};

export function useToasts() {
  const [currentToasts, setCurrentToasts] = React.useState<Toast[]>(toasts);

  React.useEffect(() => {
    const listener = (newToasts: Toast[]) => setCurrentToasts(newToasts);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return { toasts: currentToasts, remove };
}

// Note: I need to import React. 
import React from "react";
