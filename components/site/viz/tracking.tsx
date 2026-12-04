"use client";

import { AnimatePresence, motion } from "framer-motion";
import { FiBarChart2, FiBell, FiCheckCircle, FiGrid, FiHome, FiMenu, FiTrendingUp } from "react-icons/fi";
import { ISTANBUL_DISTRICTS, ISTANBUL_SOURCE, ISTANBUL_VIEW_BOX } from "@/lib/site/data/istanbul-districts";
import { BrowserStage, PhoneStage, Pointer, useTimeline } from "./stage";
import { useAnimatedNumber } from "./use-flow";

/*
 * Teacher · Student · Parent tracking app: web admin panel + parent's phone, side by side.
 * The client doesn't want the app advertised, so there is no brand, no store and no real data:
 * the web panel is drawn as a skeleton, only the Istanbul district map (the app's own borders,
 * lib/site/data/istanbul-districts.ts) and the phone profile carry made-up demo content.
 * Colors are the app's "Defter" tokens (lib/theme.ts); the map scale is its lib/mapColors.ts formula.
 * UI copy stays Turkish like the app.
 */
const C = {
  bg: "#FAF9F6",
  surface: "#FFFFFF",
  ink: "#33312E",
  bright: "#A8946E",
  pale: "#EFECE6",
  line: "#E6E2DA",
  mute: "#7A746B",
  okBg: "#EAF4E8",
  okFg: "#1E6B2A",
  waitBg: "#FDF1DC",
  waitFg: "#A35C00",
  noData: "#E2E2E2",
};

const mix = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((k, i) => Math.round(k + (y[i] - k) * t).toString(16).padStart(2, "0")).join("")}`;
};
// lib/mapColors.ts stepColor, light theme
const step = (s: number) => mix(mix(C.surface, C.bright, 0.6), C.ink, s / 4);

// Demo participation step per district (null = no unit there yet).
const STEPS: Record<number, number | null> = {
  34001: null, 34002: 1, 34003: 3, 34004: 2, 34005: 2, 34006: 3, 34007: 4, 34008: 1, 34009: 2, 34010: 4,
  34011: 1, 34012: 2, 34013: 3, 34014: 1, 34015: null, 34016: 2, 34017: 1, 34018: 2, 34019: 2, 34020: 3,
  34021: 1, 34022: 2, 34023: 4, 34024: 3, 34025: 3, 34026: 2, 34027: 4, 34028: 3, 34029: 2, 34030: 3,
  34031: null, 34032: 1, 34033: 1, 34034: null, 34035: 3, 34036: 2, 34037: 3, 34038: 4, 34039: 2,
};

// Map placement inside the 480×330 stage; pointer targets are district centers in map units.
const MAP = { x: 116, y: 116, k: 0.344 };
const at = (cx: number, cy: number) => ({ x: MAP.x + cx * MAP.k, y: MAP.y + cy * MAP.k });
const HOVERS = [
  { code: 34018, name: "Esenyurt", units: 3, rate: 71, ...at(354, 366) },
  { code: 34028, name: "Pendik", units: 5, rate: 84, ...at(712, 428) },
  { code: 34023, name: "Kadıköy", units: 6, rate: 93, ...at(559, 411) },
];

// 0 loading · 1 map fills · 2 hover Esenyurt + attendance push · 3 hover Pendik + badge
// 4 click Kadıköy + progress push · 5 rest
const DURATIONS = [1300, 1500, 1800, 1800, 2000, 2600];

export default function Tracking() {
  const { frame, ref } = useTimeline(DURATIONS, 5);

  return (
    <div ref={ref} className="relative min-w-0 sm:pb-[6%] sm:pr-[21%]" aria-hidden>
      <BrowserStage url="panel / özet">
        <WebPanel frame={frame} />
      </BrowserStage>
      {/* Phones: the phone sits under the browser at a readable size; wider screens overlap it. */}
      <div className="mx-auto mt-5 w-[52%] max-w-[13rem] sm:absolute sm:bottom-0 sm:right-0 sm:mt-0 sm:w-[24.5%] sm:max-w-none">
        <PhoneStage>
          <ParentPhone frame={frame} />
        </PhoneStage>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Web */

function Skel({ w, h = 6, className = "" }: { w: number | string; h?: number; className?: string }) {
  return <span className={`skel block ${className}`} style={{ width: w, height: h }} />;
}

function WebPanel({ frame }: { frame: number }) {
  const loaded = frame >= 1;
  const hover = frame >= 2 && frame <= 4 ? HOVERS[frame - 2] : null;
  const selected = frame >= 4 ? HOVERS[2] : null;
  const students = useAnimatedNumber(loaded ? 1248 : 0);
  const rate = useAnimatedNumber(loaded ? 86 : 0);
  const units = useAnimatedNumber(loaded ? 42 : 0);
  const pointer = hover ?? { x: 430, y: 60 };

  return (
    <div className="relative h-full w-full text-[8px]" style={{ background: C.bg, color: C.ink, fontFamily: "var(--font-plex-sans), system-ui" }}>
      {/* Top bar */}
      <div className="flex h-[26px] items-center justify-between border-b px-3" style={{ background: C.surface, borderColor: C.line }}>
        <span className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded" style={{ background: C.ink }} />
          <span className="text-[9px] font-semibold">Özet</span>
          <Skel w={46} h={5} />
        </span>
        <span className="flex items-center gap-2" style={{ color: C.mute }}>
          <FiBell size={10} />
          <span className="h-4 w-4 rounded-full" style={{ background: C.pale }} />
        </span>
      </div>

      {/* Sidebar */}
      <div className="absolute bottom-0 left-0 top-[26px] w-[96px] space-y-2.5 border-r px-2.5 pt-3" style={{ background: C.surface, borderColor: C.line }}>
        <div className="-mx-1 flex items-center gap-1.5 rounded px-1 py-1" style={{ background: C.pale }}>
          <FiHome size={9} />
          <span className="font-semibold">Özet</span>
        </div>
        {[52, 40, 58, 36, 46, 30].map((w, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm" style={{ background: C.line }} />
            <Skel w={w} h={5} />
          </div>
        ))}
        <div className="pt-1.5">
          <Skel w={34} h={4} className="mb-2 opacity-60" />
          {[44, 54, 38].map((w, i) => (
            <div key={i} className="mb-2.5 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm" style={{ background: C.line }} />
              <Skel w={w} h={5} />
            </div>
          ))}
        </div>
      </div>

      {/* KPI cards */}
      <div className="absolute left-[108px] right-[12px] top-[36px] grid h-[38px] grid-cols-3 gap-2">
        {[
          ["Öğrenci", students.toLocaleString("tr-TR")],
          ["Katılım", `%${rate}`],
          ["Birim", String(units)],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col justify-between rounded-md border px-2 py-1.5" style={{ background: C.surface, borderColor: C.line }}>
            <span style={{ color: C.mute }}>{label}</span>
            {loaded ? <span className="text-[13px] font-semibold leading-none tabular-nums">{value}</span> : <Skel w={36} h={9} />}
          </div>
        ))}
      </div>

      {/* Map card */}
      <div className="absolute left-[108px] right-[12px] top-[82px] h-[240px] rounded-md border" style={{ background: C.surface, borderColor: C.line }}>
        <div className="flex items-center gap-3 px-2 pt-1.5">
          <span className="font-semibold">İstanbul — ilçelere göre</span>
          <span className="flex items-center gap-[3px]">
            <span className="mr-0.5" style={{ color: C.mute }}>katılım</span>
            {[0, 1, 2, 3, 4].map((s) => (
              <span key={s} className="h-1.5 w-2.5 rounded-[1px]" style={{ background: step(s) }} />
            ))}
          </span>
        </div>
        <div className="h-3 px-2 pt-0.5 text-[7px]" style={{ color: C.mute }}>
          {hover ? `${hover.name}: ${hover.units} birim · %${hover.rate} katılım` : loaded ? "Bir ilçenin üzerine gelin" : ""}
        </div>
      </div>

      <svg
        viewBox={ISTANBUL_VIEW_BOX}
        className="absolute"
        style={{ left: MAP.x, top: MAP.y, width: 1000 * MAP.k, height: 533 * MAP.k }}
      >
        {ISTANBUL_DISTRICTS.map(({ code, d }, i) => {
          const s = STEPS[code];
          return (
            <path
              key={code}
              d={d}
              fill={loaded ? (s == null ? C.noData : step(s)) : "#ECEAE6"}
              stroke={C.surface}
              strokeWidth={1}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              style={{ transition: `fill 0.5s ease ${loaded && frame === 1 ? i * 22 : 0}ms` }}
            />
          );
        })}
        {[hover, selected].map((h, i) =>
          h ? (
            <path
              key={`${i}-${h.code}`}
              d={ISTANBUL_DISTRICTS.find((x) => x.code === h.code)!.d}
              fill="none"
              stroke={C.ink}
              strokeWidth={i === 1 ? 2.2 : 1.4}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ) : null
        )}
      </svg>

      <span className="absolute bottom-[12px] left-[118px] text-[6px]" style={{ color: C.mute }}>
        {ISTANBUL_SOURCE}
      </span>

      {/* Selected district: its units, as skeleton rows */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.45 }}
            className="absolute left-[118px] top-[120px] w-[112px] rounded-md border p-2 shadow-md"
            style={{ background: C.surface, borderColor: C.line }}
          >
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="font-semibold">{selected.name}</span>
              <span style={{ color: C.mute }}>{selected.units} birim</span>
            </div>
            {[0.95, 0.91, 0.88, 0.8].map((r, i) => (
              <div key={i} className="flex items-center gap-1.5 border-t py-[3px]" style={{ borderColor: C.line }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: step(r > 0.9 ? 4 : 3) }} />
                <Skel w={42 + ((i * 13) % 20)} h={4} />
                <span className="ml-auto tabular-nums" style={{ color: C.mute }}>
                  %{Math.round(r * 100)}
                </span>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <Pointer x={pointer.x} y={pointer.y} clickKey={frame === 4 ? "click" : undefined} clickDelay={frame === 4 ? 650 : undefined} />
    </div>
  );
}

/* ---------------------------------------------------------------- Phone */

function Bar({ value, color = C.ink }: { value: number; color?: string }) {
  return (
    <span className="block h-1 overflow-hidden rounded-full" style={{ background: C.pale }}>
      <span className="block h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${value}%`, background: color }} />
    </span>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-lg border px-2.5 py-2 ${className}`} style={{ background: C.surface, borderColor: C.line }}>
      {children}
    </div>
  );
}

const PUSHES = [
  { title: "Yoklama alındı", body: "Elif bugün derse katıldı." },
  { title: "Yeni gelişim kaydı", body: "Kesirler konusu tamamlandı." },
];

function ParentPhone({ frame }: { frame: number }) {
  const present = frame >= 3;
  const newRecord = frame >= 5;
  const push = frame === 2 ? PUSHES[0] : frame === 4 ? PUSHES[1] : null;

  return (
    <div className="relative h-full w-full text-[8px]" style={{ background: C.bg, color: C.ink, fontFamily: "var(--font-plex-sans), system-ui" }}>
      {/* Status bar */}
      <div className="flex h-5 items-center justify-between px-4 text-[7px] font-semibold">
        <span>09:41</span>
        <span className="h-1.5 w-4 rounded-sm" style={{ background: C.ink }} />
      </div>

      {/* Push notification */}
      <AnimatePresence>
        {push && (
          <motion.div
            key={push.title}
            initial={{ y: -46, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -46, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className="absolute inset-x-2 top-5 z-20 flex gap-1.5 rounded-xl px-2 py-1.5 shadow-lg"
            style={{ background: "rgba(255,255,255,0.97)", border: `1px solid ${C.line}` }}
          >
            <span className="mt-px grid h-4 w-4 shrink-0 place-items-center rounded" style={{ background: C.ink, color: C.bg }}>
              <FiBell size={8} />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold">{push.title}</span>
              <span className="block" style={{ color: C.mute }}>{push.body}</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Child header (initials only: the app stores no photos) */}
      <div className="flex items-center gap-2 px-3 pb-2 pt-1">
        <span className="grid h-8 w-8 place-items-center rounded-full text-[10px] font-semibold" style={{ background: C.pale, color: C.bright }}>
          EY
        </span>
        <span>
          <span className="block text-[11px] font-semibold leading-tight">Elif Yılmaz</span>
          <span className="block" style={{ color: C.mute }}>5. sınıf · Kadıköy</span>
        </span>
      </div>

      <div className="space-y-1.5 px-3">
        <Card className="flex items-center justify-between">
          <span>
            <span className="block font-semibold">Bugün</span>
            <span style={{ color: C.mute }}>Matematik · 14:00</span>
          </span>
          <motion.span
            key={String(present)}
            initial={{ scale: present ? 1.25 : 1 }}
            animate={{ scale: 1 }}
            className="flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[7px] font-semibold"
            style={present ? { background: C.okBg, color: C.okFg } : { background: C.waitBg, color: C.waitFg }}
          >
            {present && <FiCheckCircle size={7} />}
            {present ? "Geldi" : "Bekleniyor"}
          </motion.span>
        </Card>

        <div className="grid grid-cols-2 gap-1.5">
          <Card>
            <span className="block" style={{ color: C.mute }}>Bu hafta</span>
            <span className="mb-1 block text-[12px] font-semibold tabular-nums">{present ? "4/4" : "3/4"}</span>
            <Bar value={present ? 100 : 75} />
          </Card>
          <Card>
            <span className="block" style={{ color: C.mute }}>Son 8 hafta</span>
            <span className="mb-1 block text-[12px] font-semibold tabular-nums">%92</span>
            <Bar value={92} color={C.bright} />
          </Card>
        </div>

        <Card>
          <span className="mb-1 flex justify-between">
            <span className="font-semibold">Okunan kitap</span>
            <span style={{ color: C.mute }}>s. 112 / 160</span>
          </span>
          <Bar value={70} color={C.bright} />
        </Card>

        <Card>
          <span className="mb-1 block font-semibold">Son gelişim kayıtları</span>
          <AnimatePresence initial={false}>
            {newRecord && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-1.5 py-1">
                  <FiTrendingUp size={8} style={{ color: C.okFg }} />
                  <span>Kesirler tamamlandı</span>
                  <span className="ml-auto rounded px-1 text-[6.5px] font-semibold" style={{ background: C.okBg, color: C.okFg }}>yeni</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {[
            ["Ondalık sayılar", "2 gün"],
            ["Okuma: 30 sayfa", "4 gün"],
            ["Geometri tekrarı", "1 hf"],
          ].map(([label, ago]) => (
            <div key={label} className="flex items-center gap-1.5 border-t py-1" style={{ borderColor: C.line }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: C.bright }} />
              <span>{label}</span>
              <span className="ml-auto" style={{ color: C.mute }}>{ago}</span>
            </div>
          ))}
        </Card>
      </div>

      {/* Bottom tabs */}
      <div className="absolute inset-x-0 bottom-0 flex h-9 items-start justify-around border-t pt-1.5 text-[6.5px]" style={{ background: C.surface, borderColor: C.line, color: C.mute }}>
        {[
          [FiHome, "Özet", true],
          [FiGrid, "Yoklama", false],
          [FiBarChart2, "Gelişim", false],
          [FiMenu, "Menü", false],
        ].map(([Icon, label, on]) => {
          const I = Icon as typeof FiHome;
          return (
            <span key={label as string} className="flex flex-col items-center gap-0.5" style={on ? { color: C.ink, fontWeight: 600 } : undefined}>
              <I size={10} />
              {label as string}
            </span>
          );
        })}
      </div>
    </div>
  );
}
