"use client";

import { animate, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";

/** Steps a "request" through `steps` nodes, one every `stepMs`, then calls onDone. */
export function useFlow(steps: number, stepMs = 420) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(-1);
  const [done, setDone] = useState(false);
  const timers = useRef<number[]>([]);

  const clear = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  useEffect(() => clear, [clear]);

  const run = useCallback(
    (onDone: () => void) => {
      clear();
      setDone(false);
      setActive(-1);
      const step = reduce ? 0 : stepMs;
      for (let i = 0; i < steps; i++) {
        timers.current.push(window.setTimeout(() => setActive(i), step * (i + 1)));
      }
      timers.current.push(
        window.setTimeout(() => {
          setDone(true);
          onDone();
        }, step * (steps + 1))
      );
    },
    [clear, reduce, stepMs, steps]
  );

  const reset = useCallback(() => {
    clear();
    setActive(-1);
    setDone(false);
  }, [clear]);

  return { active, done, run, reset, totalMs: (reduce ? 0 : stepMs) * (steps + 1) };
}

/** Tweens a displayed number toward `value`. */
export function useAnimatedNumber(value: number) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const prev = useRef(value);

  useEffect(() => {
    const controls = animate(prev.current, value, {
      duration: reduce ? 0 : 0.8,
      ease: "easeOut",
      onUpdate: (v) => setShown(Math.round(v)),
    });
    prev.current = value;
    return () => controls.stop();
  }, [value, reduce]);

  return shown;
}

export const formatTry = (amount: number, lang: "tr" | "en") =>
  new Intl.NumberFormat(lang === "tr" ? "tr-TR" : "en-US", {
    style: "currency",
    currency: "TRY",
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 0,
  }).format(amount);
