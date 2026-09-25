"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type AlertEvent = {
  key: string;
  title: string;
  recurring: boolean;
  inDays: number;
  dateLabel: string;
  href: string;
};

type Nudge = { key: string; text: string; href: string };

const STORAGE_KEY = "motun-alerts-dismissed";

export default function UpcomingAlerts({ events, nudges }: { events: AlertEvent[]; nudges: Nudge[] }) {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setDismissed(new Set(JSON.parse(raw) as string[]));
    } catch {
      // localStorage yoksa (gizli sekme/kota) uyarılar her açılışta görünür.
    }
    setReady(true);
  }, []);

  function dismiss(key: string) {
    setDismissed((prev) => {
      const next = new Set(prev);
      next.add(key);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // yoksay
      }
      return next;
    });
  }

  if (!ready) return null;

  const evs = events.filter((e) => !dismissed.has(e.key));
  const nds = nudges.filter((n) => !dismissed.has(n.key));
  if (evs.length === 0 && nds.length === 0) return null;

  return (
    <div className="mb-4 flex flex-col gap-2">
      {nds.map((n) => (
        <div
          key={n.key}
          className="flex items-center justify-between gap-3 rounded-lg border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200"
        >
          <Link href={n.href} className="min-w-0 truncate hover:underline">
            {n.text}
          </Link>
          <button
            type="button"
            onClick={() => dismiss(n.key)}
            className="shrink-0 text-amber-600 dark:text-amber-300/70 hover:text-amber-900 dark:hover:text-amber-100"
          >
            ×
          </button>
        </div>
      ))}
      {evs.map((e) => (
        <div
          key={e.key}
          className="flex items-center justify-between gap-3 rounded-lg border border-pink-300 dark:border-pink-500/30 bg-pink-50 dark:bg-pink-500/10 px-3 py-2 text-sm text-pink-800 dark:text-pink-200"
        >
          <Link href={e.href} className="min-w-0 truncate hover:underline">
            {e.recurring ? "🔁 " : "📌 "}
            {e.title} — {e.inDays === 0 ? "bugün" : `${e.inDays} gün sonra`} ({e.dateLabel})
          </Link>
          <button
            type="button"
            onClick={() => dismiss(e.key)}
            className="shrink-0 text-pink-600 dark:text-pink-300/70 hover:text-pink-900 dark:hover:text-pink-100"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
