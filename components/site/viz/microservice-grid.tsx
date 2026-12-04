"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

// Illustrative service names for a digital banking platform (6 × 6 grid).
const SERVICES = [
  "gateway", "auth", "customer", "account", "limit", "fraud",
  "ledger", "iban", "fx", "fee", "kyc", "notify",
  "pos", "acquirer", "3ds", "settle", "report", "audit",
  "card", "token", "otp", "consent", "openbank", "transfer",
  "fast", "eft", "balance", "statement", "campaign", "loyalty",
  "scheduler", "document", "search", "config", "user", "bff",
];

const STATIC_PATH = [0, 1, 4, 5, 6, 11];

function randomPath() {
  const picks = new Set<number>();
  while (picks.size < 5) picks.add(1 + Math.floor(Math.random() * (SERVICES.length - 1)));
  return [0, ...Array.from(picks)];
}

/** A request enters at "gateway" and lights up the services it passes through. */
export default function MicroserviceGrid() {
  const reduce = useReducedMotion();
  const [path, setPath] = useState<number[]>(STATIC_PATH);
  const [step, setStep] = useState(STATIC_PATH.length - 1);

  useEffect(() => {
    if (reduce) return;
    let current = randomPath();
    let i = 0;
    setPath(current);
    setStep(0);
    const id = window.setInterval(() => {
      i += 1;
      if (i > current.length + 2) {
        current = randomPath();
        i = 0;
        setPath(current);
      }
      setStep(Math.min(i, current.length - 1));
    }, 320);
    return () => window.clearInterval(id);
  }, [reduce]);

  const visited = path.slice(0, step + 1);

  return (
    <div>
      <div className="grid grid-cols-4 gap-1 sm:grid-cols-6" aria-hidden>
        {SERVICES.map((name, idx) => {
          const order = visited.indexOf(idx);
          const isHead = order === visited.length - 1 && order !== -1;
          return (
            <span
              key={name}
              className={`truncate rounded border px-1.5 py-1 font-plex-mono text-[10px] transition-colors duration-200 ${
                order === -1
                  ? "border-bp-line bg-bp-surface text-bp-muted"
                  : isHead
                    ? "border-bp-accent bg-bp-accent text-bp-on-accent"
                    : "border-bp-accent bg-bp-accent/15 text-bp-fg"
              }`}
            >
              {name}
            </span>
          );
        })}
      </div>
      <p className="mt-3 font-plex-mono text-xs text-bp-muted">
        {visited.map((i) => SERVICES[i]).join(" → ")}
      </p>
    </div>
  );
}
