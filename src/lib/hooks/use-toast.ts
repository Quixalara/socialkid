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
  addToast: (type: ToastType, title: string, description?: string) => void;
  removeToast: (id: string) => void;
}

const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (type, title, description) => {
    const id = Math.random().toString(36).slice(2, 9);
    set((state) => ({
      toasts: [...state.toasts, { id, title, description, type }],
    }));

    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 5000);
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));

export const toast = {
  success: (title: string, description?: string) =>
    useToastStore.getState().addToast("success", title, description),
  error: (title: string, description?: string) =>
    useToastStore.getState().addToast("error", title, description),
  info: (title: string, description?: string) =>
    useToastStore.getState().addToast("info", title, description),
  warning: (title: string, description?: string) =>
    useToastStore.getState().addToast("warning", title, description),
};

export function useToasts() {
  const { toasts, removeToast } = useToastStore();
  return { toasts, remove: removeToast };
}
