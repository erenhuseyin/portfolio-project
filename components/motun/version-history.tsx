"use client";

import { useState } from "react";
import type { EntryVersion } from "@/lib/motun/types";
import RichView from "@/components/motun/rich-view";
import { restoreEntryVersion } from "@/app/motun/actions";

export default function VersionHistory({
  boardId,
  entryId,
  versions,
}: {
  boardId: string;
  entryId: string;
  versions: EntryVersion[];
}) {
  const [open, setOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="mt-10 border-t border-gray-200 dark:border-white/10 pt-4">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="text-sm text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
      >
        {open ? "▾" : "▸"} Sürüm geçmişi ({versions.length})
      </button>

      {open && (
        <div className="mt-3 flex flex-col gap-2">
          {versions.map((v) => (
            <div key={v.id} className="rounded-lg border border-gray-200 dark:border-white/10 p-3">
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setExpandedId((id) => (id === v.id ? null : v.id))}
                  className="text-sm text-gray-600 dark:text-white/60 hover:text-gray-900 dark:hover:text-white transition"
                >
                  {new Date(v.created_at).toLocaleString("tr-TR")} — {v.title}
                </button>
                <form action={restoreEntryVersion.bind(null, boardId, entryId, v.id)}>
                  <button
                    type="submit"
                    className="text-xs text-gray-500 dark:text-white/50 hover:text-gray-800 dark:hover:text-white transition"
                  >
                    Bu sürüme geri yükle
                  </button>
                </form>
              </div>
              {expandedId === v.id && (
                <div className="mt-2 pt-2 border-t border-gray-100 dark:border-white/5">
                  <RichView html={v.content} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
