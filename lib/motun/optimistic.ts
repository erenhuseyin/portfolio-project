"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import type { ActionResult } from "@/lib/motun/action-result";

/**
 * Local state that starts from a server-provided value and snaps back to the server's
 * value whenever a new one arrives (e.g. after revalidation). Lets a component update
 * the UI immediately while the server action is still in flight.
 */
export function useServerState<T>(serverValue: T) {
  const [value, setValue] = useState(serverValue);
  const [seen, setSeen] = useState(serverValue);
  if (serverValue !== seen) {
    setSeen(serverValue);
    setValue(serverValue);
  }
  return [value, setValue] as const;
}

/**
 * Runs a server action; on failure undoes the optimistic change and shows a toast.
 * Resolves to true when the action succeeded.
 */
export async function runAction(
  action: () => Promise<ActionResult | void>,
  rollback?: () => void
): Promise<boolean> {
  try {
    const result = await action();
    if (result && result.error) {
      rollback?.();
      toast.error(result.error);
      return false;
    }
    return true;
  } catch {
    rollback?.();
    toast.error("Değişiklik kaydedilemedi, tekrar dene.");
    return false;
  }
}
