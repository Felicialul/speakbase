"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useAppStore } from "@/lib/store";

export function ToastRegion() {
  const { toasts, removeToast } = useAppStore();
  return (
    <div className="toast-region" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon = toast.tone === "success" ? CheckCircle2 : toast.tone === "error" ? AlertCircle : Info;
        return (
          <div key={toast.id} className={`toast toast-${toast.tone}`} role="status">
            <Icon size={18} />
            <span>{toast.message}</span>
            <button onClick={() => removeToast(toast.id)} aria-label="关闭提示"><X size={16} /></button>
          </div>
        );
      })}
    </div>
  );
}
