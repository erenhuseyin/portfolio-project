"use client";

import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { useInView } from "react-intersection-observer";
import { useSite } from "../site-provider";
import { DemoCard } from "./demo-card";
import { formatTry, useAnimatedNumber } from "./use-flow";

// Fictional companies for the demo.
const COMPANIES = [
  "Atlas Lojistik", "Mavi Yapı", "Kuzey Gıda", "Ege Tekstil", "Nova Enerji",
  "Demir Oto", "Lale Mobilya", "Pera Medya", "Toros Kimya", "Yıldız Turizm",
];

type Deal = { id: number; name: string; value: number; stage: number };

const WON = 3;
const TICK_MS = 1500;

// Deterministic starting board so server and client render the same HTML.
const INITIAL: Deal[] = [
  { id: 0, name: COMPANIES[0], value: 45000, stage: 0 },
  { id: 1, name: COMPANIES[1], value: 30000, stage: 0 },
  { id: 2, name: COMPANIES[2], value: 80000, stage: 1 },
  { id: 3, name: COMPANIES[3], value: 55000, stage: 2 },
  { id: 4, name: COMPANIES[4], value: 65000, stage: 3 },
];

export default function CrmPipeline() {
  const { t, lang } = useSite();
  const reduce = useReducedMotion();
  const { ref, inView } = useInView({ threshold: 0.3 });
  const [deals, setDeals] = useState<Deal[]>(INITIAL);
  const [stats, setStats] = useState({ count: 0, total: 0 });
  const shownTotal = useAnimatedNumber(stats.total);
  // Mirrors `deals` so advance() can compute the next board without side effects inside a state updater.
  const dealsRef = useRef(INITIAL);
  const nextId = useRef(INITIAL.length);

  // Runs only after hydration (ticks/clicks), so Math.random is safe here.
  const advance = useCallback((id?: number) => {
    const list = dealsRef.current;
    const open = list.filter((d) => d.stage < WON);
    const target = id !== undefined ? open.find((d) => d.id === id) : open[Math.floor(Math.random() * open.length)];
    if (!target) return;

    let next = list.map((d) => (d.id === target.id ? { ...d, stage: d.stage + 1 } : d));
    if (target.stage + 1 === WON) {
      setStats((s) => ({ count: s.count + 1, total: s.total + target.value }));
      // Keep the board moving: retire the oldest won deal and add a fresh lead.
      const won = next.filter((d) => d.stage === WON);
      if (won.length > 1) next = next.filter((d) => d.id !== won[0].id);
      const newId = nextId.current++;
      next = [
        ...next,
        { id: newId, name: COMPANIES[newId % COMPANIES.length], value: (Math.floor(Math.random() * 18) + 3) * 5000, stage: 0 },
      ];
    }
    dealsRef.current = next;
    setDeals(next);
  }, []);

  useEffect(() => {
    if (reduce || !inView) return;
    const id = window.setInterval(() => advance(), TICK_MS);
    return () => window.clearInterval(id);
  }, [advance, inView, reduce]);

  return (
    <div ref={ref}>
      <DemoCard tabs={[{ id: "crm", label: t.crm.title }]}>
      <LayoutGroup>
        <div className="grid grid-cols-4 gap-1.5">
          {t.crm.stages.map((stage, col) => {
            const items = deals.filter((d) => d.stage === col);
            const won = col === WON;
            return (
              <div
                key={stage}
                className={`flex min-h-[10.5rem] min-w-0 flex-col gap-1.5 rounded-md border p-1.5 ${
                  won ? "border-bp-java/40 bg-bp-java/10" : "border-bp-line bg-bp-bg"
                }`}
              >
                <div className="flex items-baseline justify-between gap-1 px-0.5 pb-0.5 font-plex-mono text-[10px] uppercase tracking-wide text-bp-muted">
                  <span className="truncate">{stage}</span>
                  <span className="tabular-nums">{items.length}</span>
                </div>
                {items.map((deal) => (
                  <motion.button
                    key={deal.id}
                    layoutId={`deal-${deal.id}`}
                    type="button"
                    onClick={() => advance(deal.id)}
                    disabled={won}
                    initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className={`tap min-w-0 rounded border px-1.5 py-1.5 text-left shadow-sm ${
                      won
                        ? "border-bp-java/50 bg-bp-surface"
                        : "border-bp-line bg-bp-surface hover:border-bp-accent"
                    }`}
                  >
                    <span className="block break-words text-[11px] leading-tight text-bp-fg">{deal.name}</span>
                    <span className="mt-0.5 block font-plex-mono text-[10px] tabular-nums text-bp-muted">
                      {formatTry(deal.value, lang)}
                    </span>
                  </motion.button>
                ))}
              </div>
            );
          })}
        </div>
      </LayoutGroup>

      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 font-plex-mono text-[11px] text-bp-muted">
        <span>{t.crm.hint}</span>
        <span className="tabular-nums text-bp-java" aria-live="polite">
          {stats.count} {t.crm.won} · {formatTry(shownTotal, lang)}
        </span>
      </div>
      </DemoCard>
    </div>
  );
}
