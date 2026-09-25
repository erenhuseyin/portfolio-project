"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { LinkableEntry } from "@/lib/motun/wiki-link-extension";

export type WikiLinkListRef = {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
};

const WikiLinkList = forwardRef<
  WikiLinkListRef,
  { items: LinkableEntry[]; command: (item: LinkableEntry) => void }
>(({ items, command }, ref) => {
  const [selected, setSelected] = useState(0);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => setSelected(0), [items]);
  useEffect(() => {
    itemRefs.current[selected]?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (event.key === "ArrowDown") {
        setSelected((s) => (items.length ? (s + 1) % items.length : 0));
        return true;
      }
      if (event.key === "ArrowUp") {
        setSelected((s) => (items.length ? (s - 1 + items.length) % items.length : 0));
        return true;
      }
      if (event.key === "Enter") {
        if (items[selected]) command(items[selected]);
        return true;
      }
      return false;
    },
  }));

  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-400 dark:text-white/30 shadow-lg">
        Eşleşen not yok
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900 shadow-lg overflow-hidden max-w-xs">
      <div className="max-h-52 overflow-y-auto py-1">
        {items.map((item, i) => (
          <button
            key={item.id}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            type="button"
            onClick={() => command(item)}
            onMouseEnter={() => setSelected(i)}
            className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 text-sm transition ${
              i === selected
                ? "bg-gray-100 dark:bg-white/10 text-gray-900 dark:text-white"
                : "text-gray-600 dark:text-white/60"
            }`}
          >
            <span className="truncate">{item.title}</span>
            {item.boardTitle && (
              <span className="shrink-0 text-xs text-gray-400 dark:text-white/30">{item.boardTitle}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
});

WikiLinkList.displayName = "WikiLinkList";
export default WikiLinkList;
