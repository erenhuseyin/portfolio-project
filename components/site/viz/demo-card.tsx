"use client";

import { motion, useReducedMotion } from "framer-motion";
import { FiLock } from "react-icons/fi";
import { useSite } from "../site-provider";

type Tab<T extends string> = { id: T; label: string };

type Props<T extends string> = {
  /** One tab renders as a plain title chip; several render as a switch. */
  tabs: Tab<T>[];
  active?: T;
  onTab?: (id: T) => void;
  children: React.ReactNode;
};

/** Shared frame for the experience demos: tab/title chip on the left, "interactive demo" on the right. */
export function DemoCard<T extends string>({ tabs, active, onTab, children }: Props<T>) {
  const { t } = useSite();
  const single = tabs.length === 1;

  return (
    <div className="min-w-0 rounded-xl border border-bp-line bg-bp-surface/70 p-3 min-[400px]:p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div role={single ? undefined : "group"} className="flex min-w-0 rounded-md border border-bp-line bg-bp-bg p-0.5 text-xs">
          {single ? (
            <span className="rounded bg-bp-fg px-2 py-1 text-bp-bg">{tabs[0].label}</span>
          ) : (
            tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active === tab.id}
                onClick={() => onTab?.(tab.id)}
                className={`tap whitespace-nowrap rounded px-2 py-1 transition-colors ${
                  active === tab.id ? "bg-bp-fg text-bp-bg" : "text-bp-muted hover:text-bp-fg"
                }`}
              >
                {tab.label}
              </button>
            ))
          )}
        </div>
        {/* With many tabs there is no room for the label; the dot alone carries it. */}
        <span title={t.vpos.demo} className="flex shrink-0 items-center gap-1.5 font-plex-mono text-[11px] text-bp-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-bp-java" aria-hidden />
          <span className={tabs.length <= 2 ? "hidden min-[400px]:inline" : "sr-only"}>{t.vpos.demo}</span>
        </span>
      </div>
      {children}
    </div>
  );
}

/** A small browser window; the address bar animates when the host changes (redirects). */
export function MiniBrowser({ host, className = "", children }: { host: string; className?: string; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <div className="overflow-hidden rounded-lg border border-bp-line bg-bp-bg">
      <div className="flex items-center gap-2 border-b border-bp-line bg-bp-surface px-2.5 py-1.5">
        <span className="flex gap-1" aria-hidden>
          <span className="h-2 w-2 rounded-full bg-bp-line" />
          <span className="h-2 w-2 rounded-full bg-bp-line" />
          <span className="h-2 w-2 rounded-full bg-bp-line" />
        </span>
        <motion.span
          key={host}
          initial={reduce ? false : { opacity: 0, y: -3 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex min-w-0 flex-1 items-center gap-1.5 rounded bg-bp-bg px-2 py-0.5 font-plex-mono text-[11px] text-bp-muted"
          data-host={host}
        >
          <FiLock aria-hidden size={10} className="shrink-0 text-bp-java" />
          <span className="truncate">https://{host}</span>
        </motion.span>
      </div>
      <div className={`relative min-h-[17.5rem] p-3 text-sm ${className}`} aria-live="polite">
        {children}
      </div>
    </div>
  );
}
