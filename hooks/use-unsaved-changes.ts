"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";

const discardHandlers = new Map<string, () => void | Promise<void>>();

export async function discardAllUnsavedChanges() {
  await Promise.all([...discardHandlers.values()].map((handler) => handler()));
  discardHandlers.clear();
}

export function useUnsavedChanges(id: string, label: string, active: boolean, onDiscard?: () => void | Promise<void>) {
  const setUnsaved = useAppStore((state) => state.setUnsaved);

  useEffect(() => {
    setUnsaved(id, label, active);
    if (active && onDiscard) discardHandlers.set(id, onDiscard);
    else discardHandlers.delete(id);
    return () => {
      setUnsaved(id, label, false);
      discardHandlers.delete(id);
    };
  }, [active, id, label, onDiscard, setUnsaved]);
}
