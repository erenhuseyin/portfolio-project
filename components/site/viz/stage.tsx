"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useInView } from "react-intersection-observer";

/** Design size of every project mockup; it is scaled to fit its box. */
export const STAGE_W = 480;
export const STAGE_H = 330;

/**
 * A browser-window frame that renders its children at a fixed design size
 * and scales them to the available width, so tiny mockup text stays proportional.
 */
/** Renders children at a fixed design size (w × h) and scales them to the available width. */
export function ScaledStage({ w = STAGE_W, h = STAGE_H, className = "", children }: { w?: number; h?: number; className?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / w));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);

  return (
    <div ref={box} className={`relative w-full ${className}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <div className="absolute left-0 top-0 origin-top-left overflow-hidden" style={{ width: w, height: h, transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}

/** A browser-window frame around a ScaledStage, so tiny mockup text stays proportional. */
export function BrowserStage({
  url,
  children,
  inViewRef,
}: {
  url: string;
  children: React.ReactNode;
  inViewRef?: (node?: Element | null) => void;
}) {
  return (
    <div ref={inViewRef} className="min-w-0 overflow-hidden rounded-lg border border-bp-line bg-bp-bg shadow-sm">
      <div className="flex items-center gap-2 border-b border-bp-line bg-bp-surface px-3 py-1.5" aria-hidden>
        <span className="flex gap-1">
          <span className="h-2 w-2 rounded-full bg-bp-line" />
          <span className="h-2 w-2 rounded-full bg-bp-line" />
          <span className="h-2 w-2 rounded-full bg-bp-line" />
        </span>
        <span className="mx-auto truncate rounded bg-bp-bg px-3 py-0.5 font-plex-mono text-[10px] text-bp-muted">{url}</span>
      </div>
      <ScaledStage>{children}</ScaledStage>
    </div>
  );
}

/** Design size of the phone mockups. */
export const PHONE_W = 180;
export const PHONE_H = 370;

/** A dark phone bezel around a scaled 180×370 screen. */
export function PhoneStage({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[14%/7%] bg-[#1d1c1a] p-[4%] shadow-xl ring-1 ring-black/10">
      <div className="overflow-hidden rounded-[11%/5.5%]">
        <ScaledStage w={PHONE_W} h={PHONE_H}>
          {children}
        </ScaledStage>
      </div>
    </div>
  );
}

/**
 * Steps through frames with the given durations (ms), looping.
 * Pauses while off-screen; with reduced motion it stays on `staticFrame`.
 */
export function useTimeline(durations: number[], staticFrame = 0) {
  const reduce = useReducedMotion();
  const { ref, inView } = useInView({ threshold: 0.25 });
  const [frame, setFrame] = useState(reduce ? staticFrame : 0);

  useEffect(() => {
    if (reduce) {
      setFrame(staticFrame);
      return;
    }
    if (!inView) return;
    const id = window.setTimeout(() => setFrame((f) => (f + 1) % durations.length), durations[frame]);
    return () => window.clearTimeout(id);
  }, [frame, inView, reduce, durations, staticFrame]);

  return { frame, ref, reduce: Boolean(reduce) };
}

/** Reveals `text` one character at a time while `active`. */
export function Typed({ text, active, speed = 45, start = 0 }: { text: string; active: boolean; speed?: number; start?: number }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? text.length : 0);

  useEffect(() => {
    if (reduce) return setN(text.length);
    if (!active) return setN(0);
    let i = 0;
    let interval: number | undefined;
    const timeout = window.setTimeout(() => {
      interval = window.setInterval(() => {
        i += 1;
        setN(i);
        if (i >= text.length) window.clearInterval(interval);
      }, speed);
    }, start);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [active, text, speed, start, reduce]);

  return <>{text.slice(0, n)}</>;
}

/**
 * A fake mouse pointer that glides to (x, y) in stage pixels.
 * `clickKey` changes restart the click animation; `clickDelay` is when it presses.
 */
export function Pointer({ x, y, clickKey, clickDelay }: { x: number; y: number; clickKey?: string | number; clickDelay?: number }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute left-0 top-0 z-30 transition-transform duration-700 ease-out"
      style={{ transform: `translate(${x}px, ${y}px)` }}
    >
      <svg
        key={clickKey}
        width="16"
        height="20"
        viewBox="0 0 16 20"
        style={
          clickDelay !== undefined
            ? { animation: "ptr-click 0.35s ease-in-out both", animationDelay: `${clickDelay}ms`, transformOrigin: "2px 2px" }
            : undefined
        }
      >
        <path d="M1 1 L1 15 L5 11.5 L8 18 L10.5 17 L7.5 10.5 L13 10.5 Z" fill="#111" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
