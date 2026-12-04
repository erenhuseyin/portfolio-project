"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { searchEverything, type SearchResult, type SearchResultType } from "@/app/motun/search/actions";

const TYPE_LABEL: Record<SearchResultType, string> = {
  board: "Pano",
  folder: "Klasör",
  entry: "Not",
  todo: "Görev",
  plan: "Plan",
  event: "Takvim",
};

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selected, setSelected] = useState(0);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const latestQueryRef = useRef("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    function onOpenEvent() {
      setOpen(true);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("motun:open-command-palette", onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("motun:open-command-palette", onOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults([]);
      setSelected(0);
    }
  }, [open]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      latestQueryRef.current = "";
      return;
    }
    const handle = setTimeout(() => {
      const requestQuery = query;
      latestQueryRef.current = requestQuery;
      startTransition(async () => {
        const r = await searchEverything(requestQuery);
        if (latestQueryRef.current !== requestQuery) return;
        setResults(r);
        setSelected(0);
      });
    }, 200);
    return () => clearTimeout(handle);
  }, [query]);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-black/50 pt-16 sm:pt-24 px-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSelected((s) => Math.min(s + 1, results.length - 1));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setSelected((s) => Math.max(s - 1, 0));
            }
            if (e.key === "Enter" && results[selected]) go(results[selected].href);
          }}
          placeholder="Pano, klasör, not, görev ara..."
          className="w-full px-4 py-3 text-sm bg-transparent outline-none border-b border-gray-200 dark:border-white/10"
        />
        <div className="max-h-80 overflow-y-auto py-1">
          {query.trim() && !isPending && results.length === 0 && (
            <p className="px-4 py-3 text-sm text-gray-400 dark:text-white/30">Sonuç yok.</p>
          )}
          {results.map((r, i) => (
            <button
              key={`${r.type}-${r.id}`}
              type="button"
              onClick={() => go(r.href)}
              onMouseEnter={() => setSelected(i)}
              className={`w-full flex items-center gap-2 px-4 py-2 text-sm text-left transition ${
                i === selected ? "bg-gray-100 dark:bg-white/10" : ""
              }`}
            >
              <span className="text-xs text-gray-400 dark:text-white/30 w-12 shrink-0">
                {TYPE_LABEL[r.type]}
              </span>
              <span className="truncate text-gray-900 dark:text-white">{r.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
