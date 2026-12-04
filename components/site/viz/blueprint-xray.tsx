"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect } from "react";
import { useInView } from "react-intersection-observer";
import { education } from "@/lib/site/content";
import { useSite } from "../site-provider";
import { BrowserStage, STAGE_H, STAGE_W } from "./stage";

/*
 * Portfolio: a miniature of this site's hero. A scan line sweeps across it and reveals the
 * blueprint underneath: column guides, spacing, type specs and color tokens, as they are in the code.
 * The page layer uses the live bp-* tokens (it follows light/dark); the blueprint layer is fixed navy.
 */

// Shared layout (stage px) so both layers line up exactly.
const L = {
  pad: 24,
  name: { y: 58 },
  title: { y: 74, h: 62 },
  intro: { y: 150, w: 258 },
  edu: { y: 210 },
  photo: { x: 338, y: 66, s: 112 },
  section: { y: 262 },
};
const BP = { bg: "#0D2E57", line: "rgba(92,200,255,0.55)", faint: "rgba(92,200,255,0.12)", ink: "#5CC8FF", text: "#CFE6FF" };

const corners = ["-left-1.5 -top-1.5 border-l border-t", "-right-1.5 -top-1.5 border-r border-t", "-left-1.5 -bottom-1.5 border-l border-b", "-right-1.5 -bottom-1.5 border-r border-b"];

export default function BlueprintXray() {
  const reduce = useReducedMotion();
  const { ref, inView } = useInView({ threshold: 0.25 });
  const x = useMotionValue(STAGE_W * 0.55);
  const clip = useTransform(x, (v) => `inset(0 ${STAGE_W - v}px 0 0)`);
  // The tag stays on whichever side of the line has room.
  const tagX = useTransform(x, (v) => (v > STAGE_W - 60 ? "calc(-100% - 6px)" : "6px"));

  useEffect(() => {
    if (reduce || !inView) return;
    const controls = animate(x, [x.get(), STAGE_W - 6, 6, x.get()], {
      duration: 9,
      ease: "easeInOut",
      times: [0, 0.4, 0.85, 1],
      repeat: Infinity,
    });
    return () => controls.stop();
  }, [reduce, inView, x]);

  return (
    <BrowserStage url="erenhuseyin.com" inViewRef={ref}>
      <div className="relative h-full w-full" aria-hidden>
        <PageLayer />
        <motion.div className="absolute inset-0" style={{ clipPath: clip }}>
          <BlueprintLayer />
        </motion.div>
        <motion.div className="pointer-events-none absolute inset-y-0 z-10 w-0" style={{ x }}>
          <span className="absolute inset-y-0 -left-px w-[2px]" style={{ background: BP.ink, boxShadow: `0 0 10px 2px ${BP.ink}` }} />
          <motion.span
            className="absolute left-0 top-[34px] whitespace-nowrap rounded-sm px-1 py-px font-plex-mono text-[7px]"
            style={{ background: BP.ink, color: BP.bg, x: tagX }}
          >
            x-ray
          </motion.span>
        </motion.div>
      </div>
    </BrowserStage>
  );
}

/* The site as it looks: real copy, real tokens. */
function PageLayer() {
  const { t, lang } = useSite();
  return (
    <div className="absolute inset-0 overflow-hidden bg-bp-bg text-bp-fg">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(var(--bp-grid-major) 1px, transparent 1px), linear-gradient(90deg, var(--bp-grid-major) 1px, transparent 1px), linear-gradient(var(--bp-grid-minor) 1px, transparent 1px), linear-gradient(90deg, var(--bp-grid-minor) 1px, transparent 1px)",
          backgroundSize: "48px 48px, 48px 48px, 12px 12px, 12px 12px",
        }}
      />
      <div className="absolute inset-x-0 top-0 flex h-7 items-center justify-between border-b border-bp-line bg-bp-bg/80 px-4">
        <span className="text-[9px] font-semibold">{t.hero.name}</span>
        <span className="flex gap-1.5">
          <span className="rounded border border-bp-line px-1 font-plex-mono text-[6px]">EN | TR</span>
          <span className="h-3 w-3 rounded border border-bp-line" />
        </span>
      </div>

      <p className="absolute font-plex-mono text-[8px] text-bp-accent" style={{ left: L.pad, top: L.name.y }}>
        {t.hero.name}
      </p>
      <h1
        className="absolute w-[280px] text-[31px] font-semibold leading-[0.95] tracking-[-0.03em]"
        style={{ left: L.pad, top: L.title.y }}
      >
        Software
        <br />
        Developer
      </h1>
      <p className="absolute text-[8.5px] leading-relaxed text-bp-muted" style={{ left: L.pad, top: L.intro.y, width: L.intro.w }}>
        {t.hero.intro}
      </p>
      <p className="absolute font-plex-mono text-[6.5px] text-bp-muted" style={{ left: L.pad, top: L.edu.y }}>
        {education.degree[lang]} · {education.school[lang]} · {education.period}
      </p>

      <div className="absolute" style={{ left: L.photo.x, top: L.photo.y, width: L.photo.s, height: L.photo.s }}>
        {corners.map((pos) => (
          <span key={pos} className={`absolute h-2.5 w-2.5 border-bp-accent ${pos}`} />
        ))}
        <div className="relative h-full w-full overflow-hidden border border-bp-line bg-bp-surface">
          <Silhouette />
        </div>
      </div>

      <div className="absolute flex items-center gap-2" style={{ left: L.pad, right: L.pad, top: L.section.y }}>
        <span className="font-plex-mono text-[7px] text-bp-accent">01</span>
        <span className="text-[15px] font-semibold tracking-[-0.02em]">{t.experience.heading}</span>
        <span className="h-px flex-1 bg-bp-line" />
      </div>
    </div>
  );
}

/* Anonymous default avatar (gray head-and-shoulders), in place of the real photo. */
function Silhouette() {
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" style={{ background: "#D9DDE2" }}>
      <circle cx="50" cy="38" r="19" fill="#F4F5F7" />
      <path d="M12 100 C12 74 30 62 50 62 C70 62 88 74 88 100 Z" fill="#F4F5F7" />
    </svg>
  );
}

/* The same layout as a technical drawing. */
function Label({ x, y, children, align = "left" }: { x: number; y: number; children: React.ReactNode; align?: "left" | "right" }) {
  return (
    <span
      className="absolute whitespace-nowrap font-plex-mono text-[6.5px] leading-none"
      style={{ top: y, color: BP.ink, ...(align === "left" ? { left: x } : { right: STAGE_W - x }) }}
    >
      {children}
    </span>
  );
}

function Box({ x, y, w, h, hatch }: { x: number; y: number; w: number; h: number; hatch?: boolean }) {
  return (
    <span
      className="absolute"
      style={{
        left: x,
        top: y,
        width: w,
        height: h,
        border: `1px dashed ${BP.line}`,
        background: hatch ? `repeating-linear-gradient(135deg, ${BP.faint} 0 2px, transparent 2px 6px)` : undefined,
      }}
    />
  );
}

function BlueprintLayer() {
  const { photo, pad } = L;
  const guides = [pad, pad + 280, photo.x, photo.x + photo.s];
  const swatches = [
    ["bg", "var(--bp-bg)"],
    ["fg", "var(--bp-fg)"],
    ["accent", "var(--bp-accent)"],
    ["java", "var(--bp-java)"],
    ["design", "var(--bp-design)"],
    ["ai", "var(--bp-ai)"],
  ];

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        background: BP.bg,
        backgroundImage: `linear-gradient(${BP.faint} 1px, transparent 1px), linear-gradient(90deg, ${BP.faint} 1px, transparent 1px)`,
        backgroundSize: "12px 12px",
        color: BP.text,
      }}
    >
      {/* Column guides */}
      {guides.map((gx) => (
        <span key={gx} className="absolute inset-y-0 w-0" style={{ left: gx, borderLeft: `1px dashed ${BP.faint.replace("0.12", "0.35")}` }} />
      ))}

      {/* Top bar */}
      <Box x={0} y={0} w={STAGE_W} h={28} />
      <Label x={16} y={11}>header · h 56 · sticky · blur</Label>
      <Label x={464} y={11} align="right">lang · theme</Label>

      {/* Name */}
      <Box x={pad - 2} y={L.name.y - 2} w={72} h={13} />
      <Label x={pad + 76} y={L.name.y + 2}>Plex Mono 14 · --bp-accent</Label>

      {/* Title */}
      <Box x={pad - 2} y={L.title.y - 2} w={176} h={L.title.h} />
      <span className="absolute text-[31px] font-semibold leading-[0.95] tracking-[-0.03em]" style={{ left: pad, top: L.title.y, color: "transparent", WebkitTextStroke: `0.6px ${BP.ink}` }}>
        Software
        <br />
        Developer
      </span>
      <Label x={pad + 180} y={L.title.y + 6}>h1 · Plex Sans 600</Label>
      <Label x={pad + 180} y={L.title.y + 16}>72 / 0.95 · −0.03em</Label>
      <Label x={pad + 180} y={L.title.y + 26}>text-balance</Label>

      {/* Spacing marker title → intro */}
      <span className="absolute w-0" style={{ left: pad + 140, top: L.title.y + L.title.h, height: L.intro.y - L.title.y - L.title.h, borderLeft: `1px solid ${BP.ink}` }} />
      <Label x={pad + 144} y={L.title.y + L.title.h + 3}>24</Label>

      {/* Intro */}
      <Box x={pad - 2} y={L.intro.y - 2} w={L.intro.w + 4} h={50} hatch />
      <Label x={pad} y={L.intro.y + 54}>p · 18 / 1.65 · --bp-muted · max 52ch</Label>

      {/* Education */}
      <Box x={pad - 2} y={L.edu.y + 10} w={210} h={10} hatch />
      <Label x={pad + 214} y={L.edu.y + 12}>mono 14</Label>

      {/* Photo */}
      <span className="absolute" style={{ left: photo.x, top: photo.y, width: photo.s, height: photo.s, border: `1px solid ${BP.line}` }}>
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <line x1="0" y1="0" x2="100" y2="100" stroke={BP.line} strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
          <line x1="100" y1="0" x2="0" y2="100" stroke={BP.line} strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
        </svg>
        {corners.map((pos) => (
          <span key={pos} className={`absolute h-2.5 w-2.5 ${pos}`} style={{ borderColor: BP.ink }} />
        ))}
      </span>
      <span className="absolute h-0" style={{ left: photo.x, top: photo.y - 12, width: photo.s, borderTop: `1px solid ${BP.ink}` }} />
      <Label x={photo.x + photo.s / 2 - 14} y={photo.y - 21}>288 px</Label>
      <Label x={photo.x} y={photo.y + photo.s + 10}>aspect 1:1 · corner marks</Label>
      <Label x={photo.x} y={photo.y + photo.s + 20}>next/image · priority</Label>

      {/* Tokens */}
      <div className="absolute flex gap-2" style={{ left: photo.x - 52, top: L.edu.y + 16 }}>
        {swatches.map(([name, color]) => (
          <span key={name} className="flex flex-col items-center gap-0.5">
            <span className="h-3 w-3 rounded-sm" style={{ background: color, outline: `1px solid ${BP.line}` }} />
            <span className="font-plex-mono text-[5.5px]" style={{ color: BP.ink }}>{name}</span>
          </span>
        ))}
      </div>

      {/* Section heading */}
      <Box x={pad - 2} y={L.section.y - 3} w={STAGE_W - pad * 2 + 4} h={22} />
      <Label x={pad} y={L.section.y + 24}>section · numbered 01–03 · TR / EN from one dictionary</Label>
      <Label x={STAGE_W - pad} y={STAGE_H - 14} align="right">Blueprint · Tailwind tokens · IBM Plex</Label>
    </div>
  );
}
