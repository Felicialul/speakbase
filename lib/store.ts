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
  unsavedSources: Record<string, string>;
  addToast: (message: string, tone?: ToastTone) => void;
  removeToast: (id: number) => void;
  setUnsaved: (id: string, label: string, active: boolean) => void;
  clearUnsaved: () => void;
}

let toastId = 0;

export const useAppStore = create<AppStore>((set) => ({
  toasts: [],
  unsavedSources: {},
  addToast: (message, tone = "success") => {
    const id = ++toastId;
    set((state) => ({ toasts: [...state.toasts, { id, message, tone }] }));
    window.setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) }));
    }, 3500);
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
  setUnsaved: (id, label, active) => set((state) => {
    const next = { ...state.unsavedSources };
    if (active) next[id] = label;
    else delete next[id];
    return { unsavedSources: next };
  }),
  clearUnsaved: () => set({ unsavedSources: {} }),
}));
