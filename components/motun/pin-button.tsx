"use client";

import { useServerState, runAction } from "@/lib/motun/optimistic";
import type { ActionResult } from "@/lib/motun/action-result";

/** Optimistic star: flips immediately, rolls back with a toast if the action fails. */
export default function PinButton({
  pinned: serverPinned,
  action,
}: {
  pinned: boolean;
  action: () => Promise<ActionResult | void>;
}) {
  const [pinned, setPinned] = useServerState(serverPinned);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        const next = !pinned;
        setPinned(next);
        runAction(action, () => setPinned(!next));
      }}
      title={pinned ? "Sabitlemeyi kaldır" : "Sabitle"}
      aria-pressed={pinned}
      className={`-m-2 p-2 text-sm leading-none ${
        pinned ? "text-amber-500" : "text-gray-300 dark:text-white/20"
      } hover:text-amber-500 transition`}
    >
      ★
    </button>
  );
}
