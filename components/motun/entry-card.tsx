"use client";

import Link from "next/link";
import type { Entry } from "@/lib/motun/types";
import { togglePinned } from "@/app/motun/actions";
import { ENTRY_DRAG_TYPE } from "@/lib/motun/dnd";
import PinButton from "@/components/motun/pin-button";

/**
 * What the board list sends to the client: the plain-text excerpt is computed on the
 * server, so neither the full note HTML nor sanitize-html ends up in the browser.
 */
export type EntrySummary = Omit<Entry, "content"> & { excerpt: string };

export default function EntryCard({ entry, boardId }: { entry: EntrySummary; boardId: string }) {
  const { excerpt } = entry;

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(ENTRY_DRAG_TYPE, entry.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      className="rounded-xl border border-gray-200 dark:border-white/10 p-4 hover:border-gray-300 dark:hover:border-white/20 transition cursor-grab active:cursor-grabbing [@media(hover:none)]:cursor-auto"
    >
      <div className="flex items-start justify-between gap-3">
        <Link
          href={`/motun/boards/${boardId}/entries/${entry.id}`}
          className="font-medium text-gray-900 dark:text-white hover:underline"
        >
          {entry.title}
        </Link>
        <PinButton pinned={entry.pinned} action={togglePinned.bind(null, boardId, entry.id, !entry.pinned)} />
      </div>

      {excerpt && (
        <p className="mt-1 text-sm text-gray-500 dark:text-white/40 line-clamp-2">{excerpt}</p>
      )}

      {entry.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          {entry.tags.map((tag) => (
            <Link
              key={tag}
              href={`/motun/boards/${boardId}?tag=${encodeURIComponent(tag)}`}
              className="rounded-full bg-gray-50 dark:bg-white/5 text-gray-400 dark:text-white/40 px-2 py-0.5 hover:text-gray-700 dark:hover:text-white transition"
            >
              #{tag}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
