"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { attackUnit, captureCity, moveUnit, trainUnit } from "@/lib/site/hex-engine/actions";
import { createGame, endTurn } from "@/lib/site/hex-engine/game";
import { colOf, rowOf, tileCount } from "@/lib/site/hex-engine/hex";
import {
  attackTargets,
  canCapture,
  canTrain,
  combatForecast,
  isShore,
  isVisible,
  maxHp,
  playerColor,
  playerEmblem,
  reachableTiles,
  unitAt,
  unitById,
  unitCost,
  type CombatForecast,
} from "@/lib/site/hex-engine/queries";
import { randomSeed } from "@/lib/site/hex-engine/random";
import { MAP_SIZES } from "@/lib/site/hex-engine/rules";
import type { GameState, Unit } from "@/lib/site/hex-engine/types";
import { useSite } from "../site-provider";

/*
 * Kurultai, playable: the game's own rules engine (lib/site/hex-engine, copied from the
 * hex-beylikleri repo's packages/engine) runs in the browser on a tiny map against its real AI.
 * The app draws with Skia; this is an SVG port of the same tilted low-poly board (src/board/draw.ts)
 * with the Anatolia skin's parchment palette. Only spearmen exist here: no tech tree in the mini game.
 */

// A map size the app doesn't have: small enough for a phone card. createGame reads MAP_SIZES at call time.
(MAP_SIZES as Record<string, { cols: number; rows: number; maxOpponents: number }>).mini = { cols: 8, rows: 12, maxOpponents: 1 };

const W = 220;
const H = 346;
const HUD = 38;
const BAR = 70;
const SQ3 = Math.sqrt(3);

// Zoom: the board group is scaled about the SVG origin and panned. Pan is clamped so the map
// always covers the area between the HUD and the bottom bar.
const Z_MIN = 1;
const Z_MAX = 2.6;
const Z_START = 1.7;
type View = { z: number; x: number; y: number };
const clampView = ({ z, x, y }: View): View => {
  const zz = Math.min(Z_MAX, Math.max(Z_MIN, z));
  return {
    z: zz,
    x: Math.min(0, Math.max(W * (1 - zz), x)),
    y: Math.min(HUD * (1 - zz), Math.max((H - BAR) * (1 - zz), y)),
  };
};
/** Zoom to `z`, keeping the board point under (fx, fy) in place. */
const zoomAt = (v: View, z: number, fx: number, fy: number): View => {
  const zz = Math.min(Z_MAX, Math.max(Z_MIN, z));
  return clampView({ z: zz, x: fx - ((fx - v.x) * zz) / v.z, y: fy - ((fy - v.y) * zz) / v.z });
};
/** A view at zoom `z` with the board point (px, py) in the middle of the map area. */
const focusOn = (z: number, px: number, py: number): View => clampView({ z, x: W / 2 - px * z, y: (HUD + H - BAR) / 2 - py * z });
const TILT = 0.82;
const DEPTH = 0.16;
const SEA_DROP = 0.13;

const SKIN = { void: "#e9dbb7", voidLine: "#d6c294", fog: "#6b5235", ink: "#3b2614", muted: "#6b5235", surface: "#f5ead0", line: "#c4ab78", gold: "#c8962e", goldDark: "#8a6418", danger: "#a8321e", ok: "#3f7a2e" };
const TERRAIN = { sea: "#24627a", plain: "#a6c35e", forest: "#6a9e48", mountain: "#8e8b7d" };
const DEEP_SEA = "#1a4c5f";
const TREE = { light: "#7cbf52", dark: "#3f7631", trunk: "#6b4a2b" };
const ROCK = { light: "#b5af9f", mid: "#958f80", dark: "#69645a", snow: "#f4f1e8" };
const HOUSE = { wall: "#ecdfc4", wallDark: "#b9a888", roof: "#c08f4c", roofDark: "#8c6533", door: "#5a3e26" };
const FIG = { skin: "#e9c39b", skinDark: "#c99c74", steel: "#d5d8dc", steelDark: "#8d9196", wood: "#8a5d34", pole: "#3a2a1c", pants: "#3a2d24", pantsDark: "#2a201a" };

const shade = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.min(255, Math.round(c * f)).toString(16).padStart(2, "0")).join("");
};
const pts = (a: number[]) => a.map((v, k) => (k % 2 ? v.toFixed(1) + " " : v.toFixed(1) + ",")).join("");
const hex = (cx: number, cy: number, r: number) =>
  pts(Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 180) * (60 * k - 30);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a) * TILT];
  }).flat());

const T = {
  tr: {
    turn: "TUR",
    yourTurn: "Sıra sende",
    hint: "Birimine dokun, beyaz noktaya yürü, kırmızıya saldır. Şehrine dokunup birim eğit.",
    enemy: "Rakip oynuyor…",
    end: "Turu bitir",
    spear: "Mızrakçı",
    hp: "can",
    capture: "Ele geçir",
    train: (c: number) => `Mızrakçı eğit · ${c}`,
    full: "Şehir dolu ya da altın yetmiyor",
    village: "Tarafsız köy: üstüne bir birim yürüt",
    forecast: (f: CombatForecast) => `Hasar ${f.damage}${f.kills ? " (yok eder)" : ""} · karşılık ${f.retaliation}. Saldırmak için tekrar dokun.`,
    win: "Kazandın! Rakip bey düştü.",
    lose: "Başkentini kaybettin.",
    again: "Yeni harita",
    engine: "Oyunun gerçek kural motoru ve yapay zekâsı, tarayıcıda",
    pinch: "Haritayı iki parmakla kaydır ve yakınlaştır",
  },
  en: {
    turn: "TURN",
    yourTurn: "Your move",
    hint: "Tap a unit, walk to a white dot, attack a red ring. Tap your city to train.",
    enemy: "Rival is playing…",
    end: "End turn",
    spear: "Spearman",
    hp: "hp",
    capture: "Capture",
    train: (c: number) => `Train spearman · ${c}`,
    full: "City is full or gold is short",
    village: "Neutral village: walk a unit onto it",
    forecast: (f: CombatForecast) => `Deals ${f.damage}${f.kills ? " (kills)" : ""} · takes ${f.retaliation}. Tap again to attack.`,
    win: "You win! The rival bey has fallen.",
    lose: "You lost your capital.",
    again: "New map",
    engine: "The game's real rules engine and AI, running in your browser",
    pinch: "Use two fingers to move and zoom the map",
  },
};

type Selection = { kind: "unit"; id: number } | { kind: "city"; index: number } | null;

function newGame() {
  const g = createGame({ opponents: 1, difficulty: "easy", seed: randomSeed(), mapSize: "mini" as never, mapType: "continent" });
  // The terrain is known from the start on a map this small; units out of sight stay under the fog.
  g.seen.fill(1);
  return g;
}

export default function HexGame() {
  const { lang } = useSite();
  const t = T[lang];
  const game = useRef<GameState | null>(null);
  const [, setVersion] = useState(0);
  const redraw = useCallback(() => setVersion((v) => v + 1), []);
  const [sel, setSel] = useState<Selection>(null);
  const [preview, setPreview] = useState<{ target: number; forecast: CombatForecast } | null>(null);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const svgRef = useRef<SVGSVGElement>(null);
  const [view, setView] = useState<View>({ z: 1, x: 0, y: 0 });
  const dragged = useRef(false);
  // Latest view for gesture handlers that outlive a render.
  const viewRef = useRef(view);
  viewRef.current = view;
  // Active touch points and the pinch that started when the second finger landed.
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; mx: number; my: number; from: View } | null>(null);

  const geo = useMemo(() => {
    const cols = 8;
    const rows = 12;
    const r = (W - 10) / (SQ3 * (cols + 0.5));
    const mapH = r * ((1.5 * (rows - 1) + 2) * TILT + DEPTH);
    const offX = (W - r * SQ3 * (cols + 0.5)) / 2;
    const offY = HUD + (H - HUD - BAR - mapH) / 2;
    return { r, center: (i: number): [number, number] => [offX + r * SQ3 * (colOf({ cols, rows }, i) + 0.5 * (rowOf({ cols, rows }, i) & 1)) + (r * SQ3) / 2, offY + r * 1.5 * TILT * rowOf({ cols, rows }, i) + r * TILT] };
  }, []);

  /** Start zoomed in on the player's capital. */
  const focusCapital = useCallback(
    (g: GameState) => {
      const cap = g.cities.find((c) => c.owner === 0 && c.capital) ?? g.cities.find((c) => c.owner === 0);
      if (!cap) return setView({ z: 1, x: 0, y: 0 });
      const [cx, cy] = geo.center(cap.tile);
      setView(focusOn(Z_START, cx, cy));
    },
    [geo]
  );

  // Created on the client only: the seed is random and would not match a server render.
  useEffect(() => {
    game.current = newGame();
    focusCapital(game.current);
    redraw();
    return () => window.clearTimeout(timer.current);
  }, [redraw, focusCapital]);

  const s = game.current;

  const zoomBy = (f: number) => setView((v) => zoomAt(v, v.z * f, W / 2, (HUD + H - BAR) / 2));

  /*
   * Touch: one finger taps tiles and scrolls the page (touch-action: pan-y), two fingers pinch to zoom
   * and drag to pan, like an embedded map. Coordinates are in board units.
   */
  const startTouch = (e: React.PointerEvent) => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box) return;
    const k = W / box.width;
    const local = (ev: PointerEvent | React.PointerEvent) => ({ x: (ev.clientX - box.left) * k, y: (ev.clientY - box.top) * k });
    const pts = touches.current;
    if (pts.size === 0) dragged.current = false;
    pts.set(e.pointerId, local(e));

    const begin = () => {
      const [a, b] = [...pts.values()];
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, from: viewRef.current };
      dragged.current = true;
    };
    if (pts.size === 2) begin();
    if (pts.size > 1) return;

    const move = (ev: PointerEvent) => {
      if (!pts.has(ev.pointerId)) return;
      pts.set(ev.pointerId, local(ev));
      const p = pinch.current;
      if (!p || pts.size < 2) return;
      ev.preventDefault();
      const [a, b] = [...pts.values()];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const zoomed = zoomAt(p.from, (p.from.z * Math.hypot(a.x - b.x, a.y - b.y)) / p.d, p.mx, p.my);
      setView(clampView({ z: zoomed.z, x: zoomed.x + mx - p.mx, y: zoomed.y + my - p.my }));
    };
    const up = (ev: PointerEvent) => {
      pts.delete(ev.pointerId);
      if (pts.size < 2) pinch.current = null;
      if (pts.size === 2) begin();
      if (pts.size > 0) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  // Mouse/pen: drag to pan. Listeners go on window (no pointer capture) so a plain click still hits its tile.
  const startPan = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return startTouch(e);
    if (e.button !== 0) return;
    const box = svgRef.current?.getBoundingClientRect();
    if (!box) return;
    const k = W / box.width;
    const start = { x: e.clientX, y: e.clientY };
    let from: View | null = null;
    dragged.current = false;
    const move = (ev: PointerEvent) => {
      const dx = (ev.clientX - start.x) * k;
      const dy = (ev.clientY - start.y) * k;
      if (!dragged.current && Math.hypot(dx, dy) < 4) return;
      dragged.current = true;
      setView((v) => {
        from ??= v;
        return clampView({ z: from.z, x: from.x + dx, y: from.y + dy });
      });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  // Wheel zooms around the cursor; only while the pointer is over the board, so the page still scrolls elsewhere.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      const box = svg.getBoundingClientRect();
      const k = W / box.width;
      const fy = (e.clientY - box.top) * k;
      if (fy < HUD || fy > H - BAR) return;
      e.preventDefault();
      const fx = (e.clientX - box.left) * k;
      setView((v) => zoomAt(v, v.z * Math.exp(-e.deltaY * 0.0025), fx, fy));
    };
    // With two or more fingers on the board, the gesture belongs to the map, not to page scroll/zoom.
    const onTouch = (e: TouchEvent) => {
      if (e.touches.length > 1) e.preventDefault();
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    svg.addEventListener("touchstart", onTouch, { passive: false });
    svg.addEventListener("touchmove", onTouch, { passive: false });
    return () => {
      svg.removeEventListener("wheel", onWheel);
      svg.removeEventListener("touchstart", onTouch);
      svg.removeEventListener("touchmove", onTouch);
    };
  }, []);

  const unit = s && sel?.kind === "unit" ? unitById(s, sel.id) : undefined;
  const myTurn = !!s && !busy && !s.over && s.current === 0;
  const mine = !!unit && unit.owner === 0 && myTurn;
  const moves = useMemo(() => (s && unit && mine ? reachableTiles(s, unit) : new Map<number, number>()), [s, unit, mine, sel, busy]); // eslint-disable-line react-hooks/exhaustive-deps
  const attacks = useMemo(() => (s && unit && mine ? attackTargets(s, unit) : new Set<number>()), [s, unit, mine, sel, busy]); // eslint-disable-line react-hooks/exhaustive-deps

  const select = (next: Selection) => {
    setPreview(null);
    setSel(next);
    redraw();
  };

  const tap = (i: number) => {
    if (dragged.current) return;
    if (!s || !myTurn) return;
    if (unit && mine) {
      if (attacks.has(i)) {
        if (preview?.target !== i) {
          const f = combatForecast(s, unit, i);
          if (f) return setPreview({ target: i, forecast: f });
        }
        attackUnit(s, unit, i);
        return select(s.units.includes(unit) ? { kind: "unit", id: unit.id } : null);
      }
      if (moves.has(i)) {
        moveUnit(s, unit, i);
        return select({ kind: "unit", id: unit.id });
      }
    }
    if (!s.seen[i]) return select(null);
    const u = isVisible(s, i) ? unitAt(s, i) : undefined;
    const city = s.tiles[i].city;
    if (u) {
      if (sel?.kind === "unit" && sel.id === u.id && city !== null) return select({ kind: "city", index: city });
      return select({ kind: "unit", id: u.id });
    }
    if (city !== null) return select({ kind: "city", index: city });
    select(null);
  };

  const finishTurn = () => {
    if (!s || !myTurn) return;
    setSel(null);
    setPreview(null);
    setBusy(true);
    const steps = endTurn(s);
    const step = () => {
      const next = steps.next();
      redraw();
      if (next.done || next.value.kind === "humanTurnStarted") {
        setBusy(false);
        return;
      }
      timer.current = window.setTimeout(step, next.value.kind === "aiAction" ? 280 : 120);
    };
    step();
  };

  const restart = () => {
    window.clearTimeout(timer.current);
    game.current = newGame();
    focusCapital(game.current);
    setBusy(false);
    select(null);
  };

  return (
    <div className="flex min-w-0 flex-col items-center gap-3">
      <div className="w-full max-w-[290px] rounded-[2.2rem] bg-[#1d1c1a] p-2.5 shadow-xl ring-1 ring-black/10">
        <div className="relative w-full overflow-hidden rounded-[1.7rem]" style={{ aspectRatio: `${W} / ${H}`, background: SKIN.void }}>
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full select-none" style={{ fontFamily: "var(--font-plex-sans), system-ui", touchAction: "pan-y" }}>
            {s ? (
              <>
                <g transform={`translate(${view.x.toFixed(2)} ${view.y.toFixed(2)}) scale(${view.z.toFixed(3)})`} onPointerDown={startPan} style={{ cursor: view.z > 1 ? "grab" : undefined }}>
                <Board s={s} geo={geo} moves={moves} attacks={attacks} selected={unit?.tile ?? (sel?.kind === "city" ? s.cities[sel.index].tile : -1)} preview={preview?.target ?? -1} onTap={tap} />
                </g>
                <Zoom z={view.z} onIn={() => zoomBy(1.35)} onOut={() => zoomBy(1 / 1.35)} />
                <Hud s={s} t={t} busy={busy} />
                <Bar s={s} t={t} sel={sel} unit={unit} preview={preview} myTurn={myTurn} busy={busy} onEnd={finishTurn} onRestart={restart} onChange={select} />
              </>
            ) : null}
          </svg>
        </div>
      </div>
      <p className="max-w-[290px] text-center font-plex-mono text-[11px] leading-relaxed text-bp-muted">
        <span className="hidden [@media(pointer:coarse)]:block">{t.pinch}</span>
        {t.engine}
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- board */

type Geo = { r: number; center: (i: number) => [number, number] };

function Board({ s, geo, moves, attacks, selected, preview, onTap }: { s: GameState; geo: Geo; moves: Map<number, number>; attacks: Set<number>; selected: number; preview: number; onTap: (i: number) => void }) {
  const { r } = geo;
  const n = tileCount(s);
  const order = Array.from({ length: n }, (_, i) => i);
  const top = (i: number): [number, number] => {
    const [cx, cy] = geo.center(i);
    return s.tiles[i].terrain === "sea" ? [cx, cy + r * SEA_DROP] : [cx, cy];
  };

  return (
    <g>
      {/* Slabs: unexplored parchment, sea below, land with a visible side. */}
      {order.map((i) => {
        const [cx, cy] = top(i);
        if (!s.seen[i]) return <polygon key={i} points={hex(cx, cy, r * 0.98)} fill={SKIN.void} stroke={SKIN.voidLine} strokeWidth={0.6} />;
        const terr = s.tiles[i].terrain;
        const face = terr === "sea" ? (isShore(s, i) ? TERRAIN.sea : DEEP_SEA) : TERRAIN[terr];
        const depth = terr === "sea" ? r * 0.07 : r * DEPTH;
        const fog = !isVisible(s, i);
        return (
          <g key={i}>
            <polygon points={hex(cx, cy + depth, r * 0.98)} fill={shade(face, 0.62)} />
            <polygon points={hex(cx, cy, r * 0.98)} fill={face} stroke={shade(face, 0.8)} strokeWidth={0.5} strokeOpacity={0.6} />
            {s.territory[i] >= 0 && <polygon points={hex(cx, cy, r * 0.9)} fill={playerColor(s, s.territory[i])} fillOpacity={0.2} stroke={playerColor(s, s.territory[i])} strokeOpacity={0.55} strokeWidth={0.7} />}
            {fog && <polygon points={hex(cx, cy + depth / 2, r * 0.98)} fill={SKIN.fog} fillOpacity={0.45} />}
          </g>
        );
      })}

      {/* Objects back to front. */}
      {order.map((i) => {
        if (!s.seen[i]) return null;
        const [cx, cy] = top(i);
        const vis = isVisible(s, i);
        const u = vis ? unitAt(s, i) : undefined;
        return (
          <g key={`o${i}`} data-unit={u?.owner} data-at={i} opacity={vis ? 1 : 0.6} pointerEvents="none">
            <TileObjects s={s} i={i} cx={cx} cy={cy} r={r} occupied={!!u} />
            {u && <Figure s={s} u={u} cx={cx} cy={cy} r={r} />}
          </g>
        );
      })}

      {/* City labels on top. */}
      {s.cities.map((c, k) =>
        s.seen[c.tile] ? <CityLabel key={`l${k}`} s={s} index={k} at={top(c.tile)} r={r} /> : null
      )}

      {/* Highlights and tap targets. */}
      {order.map((i) => {
        const [cx, cy] = top(i);
        return (
          <g key={`h${i}`} data-tile={i} data-move={moves.has(i) || undefined} data-attack={attacks.has(i) || undefined} onClick={() => onTap(i)} style={{ cursor: "pointer" }}>
            {i === selected && <polygon points={hex(cx, cy, r * 0.9)} fill="none" stroke="#ffffff" strokeWidth={1.6} />}
            {moves.has(i) && (
              <>
                <polygon points={hex(cx, cy, r * 0.9)} fill="#ffffff" fillOpacity={0.18} />
                <ellipse cx={cx} cy={cy} rx={r * 0.14} ry={r * 0.14 * TILT} fill="#ffffff" stroke="#000" strokeOpacity={0.3} strokeWidth={0.5} />
              </>
            )}
            {attacks.has(i) && (
              <polygon points={hex(cx, cy, r * 0.78)} fill={i === preview ? "#ff4a32" : "none"} fillOpacity={0.25} stroke="#ff4a32" strokeWidth={1.6}>
                <animate attributeName="stroke-opacity" values="1;0.45;1" dur="1.2s" repeatCount="indefinite" />
              </polygon>
            )}
            <polygon points={hex(cx, cy, r)} fill="transparent" />
          </g>
        );
      })}
    </g>
  );
}

function P({ p, fill }: { p: number[]; fill: string }) {
  return <polygon points={pts(p)} fill={fill} />;
}

function TileObjects({ s, i, cx, cy, r, occupied }: { s: GameState; i: number; cx: number; cy: number; r: number; occupied: boolean }) {
  const t = s.tiles[i];
  const at = (dx: number, dy: number): [number, number] => [cx + r * dx, cy + r * dy * TILT];
  const out: React.ReactNode[] = [];
  const conifer = (x: number, y: number, h: number, key: string) => {
    const w = h * 0.44;
    out.push(
      <g key={key}>
        <P p={[x - w * 0.1, y, x + w * 0.1, y, x + w * 0.1, y - h * 0.16, x - w * 0.1, y - h * 0.16]} fill={TREE.trunk} />
        {([[0.12, 0.6, 1], [0.36, 0.83, 0.8], [0.6, 1, 0.56]] as const).map(([b, tp, k]) => (
          <g key={b}>
            <P p={[x - w * k, y - h * b, x, y - h * b + h * 0.06, x, y - h * tp]} fill={TREE.light} />
            <P p={[x, y - h * b + h * 0.06, x + w * k, y - h * b, x, y - h * tp]} fill={TREE.dark} />
          </g>
        ))}
      </g>
    );
  };
  const peak = (x: number, y: number, w: number, h: number, snow: boolean, key: string) => {
    const tx = x - w * 0.1;
    const ty = y - h;
    const xm = x + w * 0.05;
    out.push(
      <g key={key}>
        <P p={[x - w, y, tx, ty, xm, y]} fill={ROCK.light} />
        <P p={[xm, y, tx, ty, x + w, y]} fill={ROCK.dark} />
        <P p={[x - w * 0.55, y, x - w * 0.12, y - h * 0.48, xm, y]} fill={ROCK.mid} />
        {snow && <P p={[tx, ty, tx + (x - w - tx) * 0.36, ty + h * 0.36, tx + (x + w - tx) * 0.36, ty + h * 0.36]} fill={ROCK.snow} />}
      </g>
    );
  };

  if (t.terrain === "forest" && t.city === null) {
    ([[-0.02, -0.4, 0.78], [-0.42, 0.02, 0.72], [0.42, -0.02, 0.76], [-0.02, 0.36, 0.74]] as const).forEach(([dx, dy, h], k) => {
      if (occupied && (k === 0 || k === 3)) return;
      const [x, y] = at(dx, dy);
      conifer(x, y, r * h, `t${k}`);
    });
  }
  if (t.terrain === "mountain") {
    const [bx, by] = at(0.3, -0.14);
    peak(bx, by, r * 0.4, r * 0.74, true, "p1");
    const [lx, ly] = at(-0.42, 0.04);
    peak(lx, ly, r * 0.3, r * 0.5, false, "p2");
    const [mx, my] = at(-0.02, 0.26);
    peak(mx, my, r * 0.58, r * 1.08, true, "p3");
  }
  if (t.city !== null) out.push(<City key="c" s={s} index={t.city} cx={cx} cy={cy} r={r} />);
  return <>{out}</>;
}

function House({ x, y, w, h, roof, roofDark }: { x: number; y: number; w: number; h: number; roof: string; roofDark: string }) {
  const dx = w * 0.42;
  const dy = -w * 0.3;
  const rh = w * 0.5;
  const l = x - w / 2;
  const rr = x + w / 2;
  return (
    <g>
      <P p={[rr, y, rr + dx, y + dy, rr + dx, y - h + dy, rr, y - h]} fill={HOUSE.wallDark} />
      <P p={[l, y, rr, y, rr, y - h, l, y - h]} fill={HOUSE.wall} />
      <P p={[l, y - h, rr, y - h, x, y - h - rh]} fill={shade(HOUSE.wall, 0.92)} />
      <P p={[x, y - h - rh, x + dx, y - h - rh + dy, rr + dx, y - h + dy, rr, y - h]} fill={roof} />
      <P p={[l - w * 0.06, y - h + w * 0.04, x, y - h - rh, x, y - h - rh + w * 0.12, l + w * 0.04, y - h + w * 0.1]} fill={roofDark} />
      <P p={[x - w * 0.11, y, x + w * 0.11, y, x + w * 0.11, y - h * 0.58, x - w * 0.11, y - h * 0.58]} fill={HOUSE.door} />
    </g>
  );
}

const CITY_SLOTS: [number, number, number, number][] = [
  [0.02, -0.02, 0.54, 0.44],
  [-0.5, 0.16, 0.36, 0.26],
  [0.52, 0.12, 0.36, 0.26],
  [-0.4, -0.4, 0.34, 0.24],
  [0.44, -0.42, 0.34, 0.24],
];

function City({ s, index, cx, cy, r }: { s: GameState; index: number; cx: number; cy: number; r: number }) {
  const city = s.cities[index];
  const at = (dx: number, dy: number): [number, number] => [cx + r * dx, cy + r * dy * TILT];
  if (city.owner < 0) {
    return (
      <>
        {([[0.2, -0.3, 0.34], [-0.32, 0.04, 0.38], [0.2, 0.34, 0.36]] as const).map(([dx, dy, w]) => {
          const [x, y] = at(dx, dy);
          return <House key={dx + "" + dy} x={x} y={y} w={r * w} h={r * w * 0.7} roof={HOUSE.roof} roofDark={HOUSE.roofDark} />;
        })}
      </>
    );
  }
  const col = playerColor(s, city.owner);
  const slots = CITY_SLOTS.slice(0, Math.min(CITY_SLOTS.length, city.level + 1)).map((v, k) => ({ v, k })).sort((a, b) => a.v[1] - b.v[1]);
  return (
    <>
      {slots.map(({ v: [dx, dy, w, h], k }) => {
        const [x, y] = at(dx, dy);
        if (k === 0 && city.capital) {
          // The capital's keep: a stone tower under a spire in the team colour.
          const tw = r * 0.34;
          const th = r * 0.44;
          return (
            <g key={k}>
              <P p={[x - tw / 2, y, x + tw / 2, y, x + tw / 2, y - th, x - tw / 2, y - th]} fill={ROCK.light} />
              <P p={[x + tw / 2, y, x + tw * 0.92, y - tw * 0.3, x + tw * 0.92, y - th - tw * 0.3, x + tw / 2, y - th]} fill={ROCK.dark} />
              <P p={[x - tw * 0.56, y - th, x + tw * 0.2, y - th - tw * 1.1, x + tw * 0.2, y - th - tw * 0.1]} fill={col} />
              <P p={[x + tw * 0.2, y - th - tw * 0.1, x + tw * 0.2, y - th - tw * 1.1, x + tw * 0.98, y - th - tw * 0.3]} fill={shade(col, 0.68)} />
            </g>
          );
        }
        return <House key={k} x={x} y={y} w={r * w} h={r * h} roof={k === 0 ? shade(col, 0.92) : col} roofDark={shade(col, 0.68)} />;
      })}
    </>
  );
}

function CityLabel({ s, index, at: [cx, cy], r }: { s: GameState; index: number; at: [number, number]; r: number }) {
  const city = s.cities[index];
  if (city.owner < 0) return null;
  const col = playerColor(s, city.owner);
  const name = city.name;
  const w = name.length * 3.6 + 16;
  const y = cy - r * 1.6;
  return (
    <g pointerEvents="none">
      <rect x={cx - w / 2} y={y - 5} width={w} height={10} rx={2} fill={SKIN.ink} fillOpacity={0.88} />
      <rect x={cx - w / 2} y={y - 5} width={10} height={10} rx={2} fill={col} />
      <text x={cx - w / 2 + 5} y={y + 2.5} textAnchor="middle" fontSize={7} fontWeight={700} fill={city.owner === 0 || col < "#8" ? "#fff" : SKIN.ink}>
        {city.level}
      </text>
      <text x={cx - w / 2 + 13} y={y + 2.5} fontSize={6.5} fontWeight={700} fill={SKIN.surface}>
        {name}
      </text>
    </g>
  );
}

const BANNERS: number[][] = [
  [0, 0, 1, 0.5, 0, 1],
  [0, 0, 1, 0, 0.66, 0.5, 1, 1, 0, 1],
  [0, 0, 0.82, 0, 0.82, 1, 0, 1],
  [0, 0, 0.6, 0, 0.82, 0.18, 0.9, 0.5, 0.82, 0.82, 0.6, 1, 0, 1],
];

/** The spearman figure of draw.ts: shield and body in the team colour, a banner with the owner's shape. */
function Figure({ s, u, cx, cy, r }: { s: GameState; u: Unit; cx: number; cy: number; r: number }) {
  const col = playerColor(s, u.owner);
  const dark = shade(col, 0.72);
  const s0 = r * 0.56;
  const fx = cx;
  const fy = cy + r * 0.3 * TILT;
  const Q = (p: number[], fill: string, k?: number) => <P key={k} p={p.map((v, i) => (i % 2 ? fy + v * s0 : fx + v * s0))} fill={fill} />;
  const spent = u.owner === 0 && s.current === 0 && u.moved && (u.attacked || attackTargets(s, u).size === 0);
  const emblem = u.owner < 0 ? 0 : playerEmblem(s, u.owner);
  const flag = (BANNERS[emblem] ?? BANNERS[0]).map((v, k) => (k % 2 ? fy + (-2.26 + v * 0.38) * s0 : fx + (-0.36 - v * 0.62) * s0));
  const full = maxHp(u);
  const shield = [-0.62, -0.78, -0.52, -1.08, -0.26, -1.18, 0.0, -1.08, 0.08, -0.78, 0.0, -0.5, -0.26, -0.4, -0.52, -0.5];
  return (
    <g opacity={spent ? 0.6 : 1}>
      <ellipse cx={fx + s0 * 0.15} cy={fy} rx={s0 * 0.6} ry={s0 * 0.6 * 0.38 * TILT} fill="#000" fillOpacity={0.22} />
      <line x1={fx - 0.36 * s0} y1={fy - 0.9 * s0} x2={fx - 0.36 * s0} y2={fy - 2.3 * s0} stroke={FIG.pole} strokeWidth={Math.max(0.8, s0 * 0.06)} />
      <polygon points={pts(flag)} fill={col} stroke="#14181a" strokeOpacity={0.55} strokeWidth={0.4} />
      {Q([-0.22, 0, -0.05, 0, -0.05, -0.5, -0.24, -0.5], FIG.pants, 1)}
      {Q([0.05, 0, 0.22, 0, 0.24, -0.5, 0.05, -0.5], FIG.pantsDark, 2)}
      {Q([-0.34, -0.45, 0, -0.45, 0, -1.15, -0.3, -1.1], col, 3)}
      {Q([0, -0.45, 0.34, -0.45, 0.3, -1.1, 0, -1.15], dark, 4)}
      {Q([-0.17, -1.15, 0, -1.15, 0, -1.49, -0.17, -1.42], FIG.skin, 5)}
      {Q([0, -1.15, 0.17, -1.15, 0.17, -1.42, 0, -1.49], FIG.skinDark, 6)}
      {Q([-0.21, -1.37, 0, -1.37, 0, -1.71], FIG.steel, 7)}
      {Q([0, -1.37, 0.21, -1.37, 0, -1.71], FIG.steelDark, 8)}
      <line x1={fx + 0.44 * s0} y1={fy + 0.08 * s0} x2={fx + 0.44 * s0} y2={fy - 1.98 * s0} stroke={FIG.wood} strokeWidth={Math.max(0.8, s0 * 0.07)} />
      {Q([0.44, -2.26, 0.52, -2, 0.44, -1.94, 0.36, -2], FIG.steel, 9)}
      {Q(shield, shade(col, 1.25), 10)}
      {Q(shield.map((v, k) => (k % 2 ? -0.79 + (v + 0.79) * 0.8 : -0.27 + (v + 0.27) * 0.8)), col, 11)}
      {Q([-0.27, -0.79, 0, -1, 0.04, -0.79, 0, -0.58], dark, 12)}
      {u.hp < full && (
        <g>
          <rect x={cx - r * 0.35 - 0.6} y={fy + s0 * 0.18 - 0.6} width={r * 0.7 + 1.2} height={3.2} fill="#0a1417" fillOpacity={0.85} />
          <rect x={cx - r * 0.35} y={fy + s0 * 0.18} width={(r * 0.7 * u.hp) / full} height={2} fill={u.hp / full > 0.5 ? "#7fc27a" : u.hp / full > 0.25 ? "#e3b450" : "#e0603f"} />
        </g>
      )}
    </g>
  );
}

/* ------------------------------------------------------------- chrome */

function Hud({ s, t, busy }: { s: GameState; t: (typeof T)["tr"]; busy: boolean }) {
  return (
    <g pointerEvents="none">
      <rect x={0} y={0} width={W} height={HUD} fill={SKIN.surface} />
      <line x1={0} y1={HUD} x2={W} y2={HUD} stroke={SKIN.line} strokeWidth={0.8} />
      <text x={14} y={24} fontSize={11} fontWeight={700} letterSpacing={1.2} fill={SKIN.ink}>
        {t.turn} {s.turn}
      </text>
      <text x={W / 2} y={24} textAnchor="middle" fontSize={8} fill={busy ? SKIN.danger : SKIN.muted}>
        {busy ? t.enemy : s.over ? "" : t.yourTurn}
      </text>
      <circle cx={W - 40} cy={20.5} r={5} fill={SKIN.gold} stroke={SKIN.goldDark} strokeWidth={0.8} />
      <text x={W - 31} y={24} fontSize={11} fontWeight={700} fill={SKIN.ink}>
        {s.players[0].gold}
      </text>
    </g>
  );
}

/** + / − in the board's top-right corner. */
function Zoom({ z, onIn, onOut }: { z: number; onIn: () => void; onOut: () => void }) {
  const S = 20;
  const x = W - S - 7;
  // Each button gets a larger transparent hit area so it is easy to tap on a phone.
  const btn = (y: number, label: string, onClick: () => void, disabled: boolean, aria: string) => (
    <g onClick={disabled ? undefined : onClick} style={{ cursor: disabled ? "default" : "pointer" }} opacity={disabled ? 0.4 : 1} role="button" aria-label={aria} data-zoom={label}>
      <rect x={x - 7} y={y - 3} width={S + 14} height={S + 6} fill="transparent" />
      <rect x={x} y={y} width={S} height={S} rx={4} fill={SKIN.surface} stroke={SKIN.line} strokeWidth={0.8} />
      <path d={label === "+" ? `M${x + 5.5} ${y + 10}h9M${x + 10} ${y + 5.5}v9` : `M${x + 5.5} ${y + 10}h9`} stroke={SKIN.ink} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
  return (
    <g>
      {btn(HUD + 8, "+", onIn, z >= Z_MAX - 0.01, "zoom in")}
      {btn(HUD + 8 + S + 6, "-", onOut, z <= Z_MIN + 0.01, "zoom out")}
    </g>
  );
}

function Button({ x, y, w, label, onClick, primary = true, disabled }: { x: number; y: number; w: number; label: string; onClick: () => void; primary?: boolean; disabled?: boolean }) {
  return (
    <g onClick={disabled ? undefined : onClick} style={{ cursor: disabled ? "default" : "pointer" }} opacity={disabled ? 0.45 : 1}>
      <rect x={x} y={y} width={w} height={22} rx={4} fill={primary ? SKIN.gold : SKIN.surface} stroke={primary ? SKIN.goldDark : SKIN.line} strokeWidth={0.8} />
      <text x={x + w / 2} y={y + 14.5} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={SKIN.ink}>
        {label}
      </text>
    </g>
  );
}

function Bar({ s, t, sel, unit, preview, myTurn, busy, onEnd, onRestart, onChange }: {
  s: GameState;
  t: (typeof T)["tr"];
  sel: Selection;
  unit: Unit | undefined;
  preview: { target: number; forecast: CombatForecast } | null;
  myTurn: boolean;
  busy: boolean;
  onEnd: () => void;
  onRestart: () => void;
  onChange: (next: Selection) => void;
}) {
  const y0 = H - BAR;
  let line = t.hint;
  let action: React.ReactNode = null;

  if (s.over) {
    line = s.over === "win" ? t.win : t.lose;
    action = <Button x={W / 2 - 45} y={y0 + 34} w={90} label={t.again} onClick={onRestart} />;
  } else if (preview) {
    line = t.forecast(preview.forecast);
  } else if (unit) {
    line = `${unit.owner < 0 ? "Milis" : t.spear} · ${t.hp} ${unit.hp}/${maxHp(unit)}`;
    if (unit.owner === 0 && myTurn && canCapture(s, unit)) {
      action = (
        <Button
          x={14}
          y={y0 + 34}
          w={88}
          label={t.capture}
          onClick={() => {
            captureCity(s, unit);
            onChange({ kind: "city", index: s.tiles[unit.tile].city! });
          }}
        />
      );
    }
  } else if (sel?.kind === "city") {
    const city = s.cities[sel.index];
    if (city.owner < 0) line = t.village;
    else {
      line = `${city.name} · ${city.capital ? "★ " : ""}Lv ${city.level}`;
      if (city.owner === 0 && myTurn) {
        const ok = canTrain(s, 0, sel.index, "spear");
        action = (
          <Button
            x={14}
            y={y0 + 34}
            w={110}
            label={ok ? t.train(unitCost(s, 0, "spear")) : t.full}
            disabled={!ok}
            onClick={() => {
              trainUnit(s, 0, sel.index, "spear");
              onChange({ kind: "city", index: sel.index });
            }}
          />
        );
      }
    }
  }

  return (
    <g>
      <rect x={0} y={y0} width={W} height={BAR} fill={SKIN.surface} />
      <line x1={0} y1={y0} x2={W} y2={y0} stroke={SKIN.line} strokeWidth={0.8} />
      <foreignObject x={12} y={y0 + 6} width={W - 24} height={26}>
        <p style={{ margin: 0, fontSize: 7.5, lineHeight: 1.35, color: SKIN.ink }}>{line}</p>
      </foreignObject>
      {action}
      {!s.over && <Button x={W - 84} y={y0 + 34} w={70} label={t.end} onClick={onEnd} disabled={!myTurn || busy} primary={!action} />}
    </g>
  );
}
