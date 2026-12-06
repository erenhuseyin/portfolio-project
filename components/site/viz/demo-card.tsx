"use client";

import { motion, useReducedMotion } from "framer-motion";
import { FiLock } from "react-icons/fi";

/** Shared frame for the experience demos. */
export function DemoCard({ children }: { children: React.ReactNode }) {
  return <div className="min-w-0 rounded-xl border border-bp-line bg-bp-surface/70 p-3 min-[400px]:p-4">{children}</div>;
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
