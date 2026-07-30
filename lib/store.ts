"use client";

import { create } from "zustand";

type ToastTone = "success" | "error" | "info";

interface ToastMessage {
  id: number;
  message: string;
  tone: ToastTone;
}

interface AppStore {
  toasts: ToastMessage[];
  addToast: (message: string, tone?: ToastTone) => void;
  removeToast: (id: number) => void;
}

let toastId = 0;

export const useAppStore = create<AppStore>((set) => ({
  toasts: [],
  addToast: (message, tone = "success") => {
    const id = ++toastId;
    set((state) => ({ toasts: [...state.toasts, { id, message, tone }] }));
    window.setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) }));
    }, 3500);
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
}));
