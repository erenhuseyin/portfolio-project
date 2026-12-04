"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Inter } from "next/font/google";
import { FiMoon, FiSearch, FiWifi } from "react-icons/fi";
import { useSite } from "../site-provider";
import { PhoneStage, Pointer, ScaledStage, Typed, useTimeline } from "./stage";

/*
 * Agenda: my own notes, planner and to-do app, shown as it really looks (the app's own layout and
 * Tailwind gray/amber/pink styling, Inter, Turkish UI) inside a macOS window, with the same
 * responsive web app on a phone. All content is made up and the app is private, so there is no link.
 * Screens follow the real pages: home (quick capture, stats, "Bugün"), a board (notes, to-dos),
 * the weekly plan, and the ⌘K command palette.
 */

// Only used inside a demo further down the page, so no preload.
const inter = Inter({ subsets: ["latin"], display: "swap", preload: false });

// Tailwind palette the app uses.
const G = { 50: "#f9fafb", 100: "#f3f4f6", 200: "#e5e7eb", 300: "#d1d5db", 400: "#9ca3af", 500: "#6b7280", 700: "#374151", 900: "#111827" };
const AMBER = { 50: "#fffbeb", 600: "#d97706" };
const PINK = { 50: "#fdf2f8", 300: "#f9a8d4", 800: "#9d174d" };
const RED = { 50: "#fef2f2", 600: "#dc2626" };
const BLUE = { 50: "#eff6ff", 600: "#2563eb" };

const MENU = { tr: ["Dosya", "Düzen", "Görünüm", "Pencere", "Yardım"], en: ["File", "Edit", "View", "Window", "Help"] };
const CLOCK = { tr: "Per 3 Ara  14:32", en: "Thu 3 Dec  14:32" };

/*
 * Frames: 0 type a quick to-do · 1 click "Ekle" · 2 added, click board "İş" · 3 tick a to-do
 * 4 click "Planlar" · 5 grab a plan item · 6 drag it to Friday · 7 dropped · 8 ⌘K palette
 */
const DURATIONS = [2600, 1000, 1400, 1100, 1100, 1000, 1500, 900, 3000];

// Window content origin on the 480×330 stage.
const WX = 20;
const WY = 40;
const P = (x: number, y: number) => ({ x: WX + x, y: WY + y });

const NAV = [
  { label: "İş", x: 118, board: true },
  { label: "Kişisel", x: 138, board: true },
  { label: "Kitaplar", x: 172, board: true },
  { label: "Planlar", x: 210 },
  { label: "Takvim", x: 240 },
  { label: "Şablonlar", x: 270 },
  { label: "Çöp Kutusu", x: 308 },
];

// Weekly plan grid (content-local).
const COL = (c: number) => 14 + c * 104;
const DAY_Y = [74, 156];
const ITEM_Y = (i: number) => 20 + i * 12;

const POINTER = [
  P(150, 83), // 0 quick capture input
  P(390, 83), // 1 Ekle
  P(121, 13), // 2 nav İş
  P(32, 190), // 3 to-do checkbox
  P(216, 13), // 4 nav Planlar
  P(COL(3) + 30, DAY_Y[0] + ITEM_Y(1) + 4), // 5 grab "Kod inceleme"
  P(COL(0) + 30, DAY_Y[1] + ITEM_Y(1) + 4), // 6 drag to Friday
  P(COL(0) + 36, DAY_Y[1] + ITEM_Y(1) + 12), // 7 let go
  P(300, 200), // 8 aside
];

export default function Agenda() {
  const { lang } = useSite();
  const { frame, ref } = useTimeline(DURATIONS, 0);
  const view = frame <= 2 ? "home" : frame <= 4 ? "board" : "plans";
  const added = frame >= 2;
  const ticked = frame >= 4;
  const moved = frame >= 6;

  return (
    <div ref={ref} className={`relative min-w-0 sm:pb-[6%] sm:pr-[21%] ${inter.className}`} aria-hidden>
      <div className="overflow-hidden rounded-lg border border-bp-line shadow-sm">
        <ScaledStage>
          <div
            className="relative h-full w-full"
            style={{ color: G[900], background: "radial-gradient(120% 90% at 15% 10%, #f7d9b5 0%, #e8b9c9 38%, #a9b6e6 70%, #7f9bd6 100%)" }}
          >
            <MenuBar lang={lang} />
            <div
              className="absolute overflow-hidden rounded-[9px]"
              style={{ left: WX, top: WY - 20, width: 440, height: 262, background: G[50], boxShadow: "0 18px 40px rgba(30,30,60,0.35), 0 0 0 0.5px rgba(0,0,0,0.25)" }}
            >
              <TitleBar />
              <div className="relative h-[242px] text-[7px]">
                <AppHeader active={view === "plans" ? "Planlar" : view === "board" ? "İş" : null} />
                {view === "home" && <Home frame={frame} added={added} />}
                {view === "board" && <BoardPage ticked={ticked} />}
                {view === "plans" && <Plans frame={frame} moved={moved} />}
                <AnimatePresence>{frame === 8 && <Palette />}</AnimatePresence>
                <AnimatePresence>
                  {frame === 2 && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="absolute right-[10px] top-[30px] z-20 flex items-center gap-[4px] rounded-[5px] bg-white px-[7px] py-[4px] shadow-md"
                    >
                      <span className="flex h-[8px] w-[8px] items-center justify-center rounded-full text-[5px] text-white" style={{ background: "#22c55e" }}>
                        ✓
                      </span>
                      Görev eklendi
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
            <Dock />
            <Pointer x={POINTER[frame].x} y={POINTER[frame].y} clickKey={[1, 2, 3, 4].includes(frame) ? frame : undefined} clickDelay={[1, 2, 3, 4].includes(frame) ? 650 : undefined} />
          </div>
        </ScaledStage>
      </div>
      {/* Phones: the phone sits under the browser at a readable size; wider screens overlap it. */}
      <div className="mx-auto mt-5 w-[52%] max-w-[13rem] sm:absolute sm:bottom-0 sm:right-0 sm:mt-0 sm:w-[24.5%] sm:max-w-none">
        <PhoneStage>
          <Phone added={added} ticked={ticked} moved={frame >= 7} />
        </PhoneStage>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- macOS */

function MenuBar({ lang }: { lang: "tr" | "en" }) {
  return (
    <div className="absolute inset-x-0 top-0 z-10 flex h-[13px] items-center gap-[9px] px-2 text-[7px]" style={{ background: "rgba(255,255,255,0.55)", backdropFilter: "blur(8px)" }}>
      <AppIcon size={8} />
      <span className="font-bold">Agenda</span>
      {MENU[lang].map((m) => (
        <span key={m}>{m}</span>
      ))}
      <span className="ml-auto flex items-center gap-[7px]">
        <FiWifi size={7} />
        <Battery />
        <FiSearch size={7} />
        <span className="tabular-nums">{CLOCK[lang]}</span>
      </span>
    </div>
  );
}

function TitleBar() {
  return (
    <div className="relative flex h-[20px] items-center justify-center border-b text-[7px] font-semibold" style={{ background: "#f1f1f3", borderColor: G[200], color: G[700] }}>
      <span className="absolute left-[9px] flex gap-[5px]">
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
          <span key={c} className="h-[7px] w-[7px] rounded-full" style={{ background: c, boxShadow: "inset 0 0 0 0.5px rgba(0,0,0,0.15)" }} />
        ))}
      </span>
      Agenda
    </div>
  );
}

function Battery({ w = 10 }: { w?: number }) {
  return (
    <span className="inline-block h-[5px] rounded-[1.5px] border" style={{ width: w, borderColor: G[900] }}>
      <span className="block h-full w-[70%]" style={{ background: G[900] }} />
    </span>
  );
}

/** The app icon: a dark squircle with a page and a tick (the app's black-and-white look). */
function AppIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <rect x="1" y="1" width="22" height="22" rx="6" fill={G[900]} />
      <rect x="6" y="5" width="12" height="14" rx="2" fill="#fff" />
      <path d="M8.5 12.2l2.2 2.2 4.3-4.6" stroke={AMBER[600]} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Dock() {
  const tiles = ["#60a5fa", "#34d399", "#f472b6", null, "#a78bfa", "#94a3b8"];
  return (
    <div
      className="absolute bottom-[6px] left-1/2 flex -translate-x-1/2 items-end gap-[5px] rounded-[9px] p-[4px] px-[6px]"
      style={{ background: "rgba(255,255,255,0.4)", backdropFilter: "blur(10px)", boxShadow: "0 0 0 0.5px rgba(255,255,255,0.6)" }}
    >
      {tiles.map((c, i) =>
        c ? (
          <span key={i} className="h-[22px] w-[22px] rounded-[6px]" style={{ background: `linear-gradient(180deg, ${c}, ${c}cc)`, opacity: 0.85 }} />
        ) : (
          <span key={i} className="relative flex flex-col items-center">
            <AppIcon size={26} />
            <span className="absolute -bottom-[3px] h-[2px] w-[2px] rounded-full" style={{ background: G[900] }} />
          </span>
        )
      )}
    </div>
  );
}

/* ------------------------------------------------------- app: shared */

const box = "rounded-[6px] border bg-transparent";
const border = { borderColor: G[200] };

function AppHeader({ active }: { active: string | null }) {
  return (
    <div className="relative h-[26px] border-b" style={border}>
      <span className="absolute left-[14px] top-[7px] text-[10px] font-semibold">agenda</span>
      {NAV.map((n) => (
        <span key={n.label} className="absolute top-[9px] flex items-center gap-[1px]" style={{ left: n.x, color: active === n.label ? G[900] : G[500] }}>
          {n.label}
          {n.board && <span className="text-[5px]">▾</span>}
        </span>
      ))}
      <span className="absolute right-[44px] top-[7px] flex items-center gap-[3px] rounded-[4px] border px-[4px] py-[1.5px] text-[6px]" style={{ ...border, color: G[400] }}>
        Ara
        <kbd className="rounded-[2px] border px-[2px] font-sans" style={border}>
          ⌘K
        </kbd>
      </span>
      <span className="absolute right-[14px] top-[9px]" style={{ color: G[500] }}>
        Çıkış
      </span>
    </div>
  );
}

function Check({ done, size = 8 }: { done: boolean; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-[2px] border transition-colors duration-300"
      style={{ width: size, height: size, fontSize: size * 0.6, background: done ? G[900] : "transparent", borderColor: done ? G[900] : G[300], color: "#fff" }}
    >
      {done ? "✓" : ""}
    </span>
  );
}

const Chip = ({ children, bg, fg }: { children: React.ReactNode; bg: string; fg: string }) => (
  <span className="shrink-0 rounded-[3px] px-[3px] py-[0.5px] text-[5.5px]" style={{ background: bg, color: fg }}>
    {children}
  </span>
);

type AgendaRow = { key: string; kind: string; label: string; done?: boolean };

const BASE_ROWS: AgendaRow[] = [
  { key: "p1", kind: "Plan", label: "Kod inceleme" },
  { key: "p2", kind: "Plan", label: "Sabah koşusu", done: true },
  { key: "e1", kind: "Takvim", label: "Diş hekimi 15:00" },
  { key: "o1", kind: "Gecikmiş", label: "Faturayı öde" },
  { key: "t1", kind: "Görev", label: "Haftalık raporu gönder" },
];

function todayRows(added: boolean, ticked: boolean, moved: boolean) {
  const rows = BASE_ROWS.filter((r) => !(ticked && r.key === "t1") && !(moved && r.key === "p1"));
  return added ? [...rows, { key: "t2", kind: "Görev", label: "Kargo takibini yap" }] : rows;
}

function AgendaList({ rows, size = 7 }: { rows: AgendaRow[]; size?: number }) {
  return (
    <div className="flex flex-col">
      <AnimatePresence initial={false}>
        {rows.map((r) => (
          <motion.div
            key={r.key}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: size * 1.7 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35 }}
            className="flex items-center gap-[4px] overflow-hidden border-b"
            style={{ borderColor: G[100], fontSize: size }}
          >
            <Chip bg={r.kind === "Gecikmiş" ? RED[50] : G[100]} fg={r.kind === "Gecikmiş" ? RED[600] : G[500]}>
              {r.kind}
            </Chip>
            <span className="truncate" style={{ color: r.done ? G[400] : G[700], textDecoration: r.done ? "line-through" : undefined }}>
              {r.label}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function stats(added: boolean, ticked: boolean) {
  return [
    { label: "Pano", value: "4" },
    { label: "Not", value: "38" },
    { label: "Açık görev", value: String(12 + (added ? 1 : 0) - (ticked ? 1 : 0)) },
    { label: "Bu hafta not", value: "6" },
    { label: "Bu hafta plan", value: "5/9" },
  ];
}

/* --------------------------------------------------------- app: pages */

function Home({ frame, added }: { frame: number; added: boolean }) {
  return (
    <div className="px-[14px] pt-[8px]">
      <div className="flex items-center gap-[8px]">
        <span className={`${box} flex h-[16px] flex-1 items-center px-[6px]`} style={{ borderColor: G[300], color: G[400] }}>
          Tüm panolarda ara...
        </span>
        <span className="rounded-full px-[8px] py-[3px] text-white" style={{ background: G[900] }}>
          + Yeni Pano
        </span>
      </div>

      <div className="mt-[6px] flex h-[14px] items-center justify-between rounded-[5px] border px-[6px]" style={{ borderColor: PINK[300], background: PINK[50], color: PINK[800] }}>
        <span>📌 Annemin doğum günü — 2 gün sonra (5 Ara Cmt)</span>
        <span>×</span>
      </div>

      {/* Quick capture */}
      <div className="mt-[6px] flex h-[24px] items-center gap-[5px] rounded-[7px] border px-[4px]" style={border}>
        <span className="flex rounded-[5px] border p-[1px] text-[6px]" style={border}>
          <span className="rounded-[4px] px-[4px] py-[1.5px]" style={{ color: G[500] }}>
            Not
          </span>
          <span className="rounded-[4px] px-[4px] py-[1.5px] text-white" style={{ background: G[900] }}>
            Görev
          </span>
        </span>
        <span className={`${box} flex h-[16px] flex-1 items-center px-[6px]`} style={{ borderColor: frame <= 1 ? G[500] : G[300] }}>
          {frame === 0 ? (
            <Typed text="Kargo takibini yap" active speed={75} start={700} />
          ) : frame === 1 ? (
            "Kargo takibini yap"
          ) : (
            <span style={{ color: G[400] }}>Hızlı görev, Enter&apos;a bas...</span>
          )}
        </span>
        <span className={`${box} flex h-[16px] w-[44px] items-center justify-between px-[5px]`} style={{ borderColor: G[300] }}>
          İş <span className="text-[5px]">▾</span>
        </span>
        <span className="flex h-[16px] items-center rounded-[5px] px-[8px] font-medium text-white" style={{ background: G[900] }}>
          Ekle
        </span>
      </div>

      <div className="mt-[7px] grid grid-cols-5 gap-[5px]">
        {stats(added, false).map((s) => (
          <div key={s.label} className="rounded-[7px] border p-[5px]" style={border}>
            <div className="text-[12px] font-semibold leading-none">{s.value}</div>
            <div className="mt-[3px] text-[6px]" style={{ color: G[500] }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-[7px] rounded-[7px] border px-[8px] py-[5px]" style={border}>
        <div className="mb-[2px] flex items-center justify-between">
          <span className="font-medium" style={{ color: G[500] }}>
            Bugün
          </span>
          <span className="text-[6px]" style={{ color: G[400] }}>
            3 Ara Per
          </span>
        </div>
        <AgendaList rows={todayRows(added, false, false)} />
      </div>
    </div>
  );
}

function BoardPage({ ticked }: { ticked: boolean }) {
  const pill = "rounded-full border px-[6px] py-[2px]";
  return (
    <div className="px-[14px] pt-[7px]">
      <div className="flex items-start justify-between">
        <div>
          <span style={{ color: G[400] }}>← Panolar</span>
          <p className="mt-[2px] text-[10px] font-semibold">İş</p>
        </div>
        <div className="flex items-center gap-[5px] text-[6.5px]" style={{ color: G[500] }}>
          <span style={{ color: G[400] }}>Düzenle</span>
          <span className={pill} style={{ borderColor: G[300] }}>
            + Klasör
          </span>
          <span className={pill} style={{ borderColor: G[300] }}>
            + Yeni not
          </span>
          <span className="rounded-full px-[6px] py-[2px] text-white" style={{ background: G[900] }}>
            + Detaylı görev
          </span>
        </div>
      </div>

      <p className="mb-[3px] mt-[7px] font-medium" style={{ color: G[500] }}>
        Notlar
      </p>
      <div className="grid grid-cols-2 gap-[5px]">
        {[
          { t: "Sprint notları", e: "Bu haftanın odağı ödeme akışı. [[Ödeme akışı]] notunda ayrıntılar…", tags: ["sprint", "ödeme"] },
          { t: "Toplantı: ürün sync", e: "Kararlar: callback süresi 30 sn, hata kodları tek listede…", tags: ["toplantı"] },
        ].map((n) => (
          <div key={n.t} className="rounded-[7px] border px-[7px] py-[5px]" style={border}>
            <p className="font-medium">{n.t}</p>
            <p className="mt-[2px] line-clamp-2 text-[6px] leading-[1.4]" style={{ color: G[500] }}>
              {n.e}
            </p>
            <div className="mt-[3px] flex gap-[3px]">
              {n.tags.map((tag) => (
                <span key={tag} className="rounded-full px-[4px] text-[5.5px]" style={{ background: G[50], color: G[400], boxShadow: `inset 0 0 0 0.5px ${G[200]}` }}>
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="mb-[3px] mt-[7px] font-medium" style={{ color: G[500] }}>
        Görevler
      </p>
      <span className={`${box} flex h-[14px] items-center px-[6px]`} style={{ borderColor: G[300], color: G[400] }}>
        Hızlı görev ekle, Enter&apos;a bas...
      </span>
      <p className="mb-[3px] mt-[5px] text-[5.5px] font-medium uppercase tracking-wide" style={{ color: G[400] }}>
        Bugün
      </p>
      <div className="flex flex-col gap-[4px]">
        {[
          { t: "Haftalık raporu gönder", pr: ["Yüksek", RED[50], RED[600]], due: "3 Ara Per", sub: null as string | null, done: ticked },
          { t: "Kod inceleme yorumlarını kapat", pr: ["Orta", BLUE[50], BLUE[600]], due: "3 Ara Per", sub: "1/3 alt görev", done: false },
        ].map((r) => (
          <div key={r.t} className="flex items-start gap-[5px] rounded-[7px] border px-[7px] py-[5px]" style={border}>
            <span className="mt-[1px] text-[6px]" style={{ color: G[300] }}>
              ⠿
            </span>
            <Check done={r.done} size={9} />
            <div className="min-w-0 flex-1">
              <p className="font-medium transition-colors duration-300" style={{ color: r.done ? G[400] : G[900], textDecoration: r.done ? "line-through" : undefined }}>
                {r.t}
              </p>
              <div className="mt-[3px] flex items-center gap-[3px]">
                <Chip bg={r.pr[1]} fg={r.pr[2]}>
                  {r.pr[0]}
                </Chip>
                <Chip bg={AMBER[50]} fg={AMBER[600]}>
                  {r.due}
                </Chip>
                {r.sub && (
                  <span className="text-[5.5px]" style={{ color: G[400] }}>
                    ▸ {r.sub}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const WEEK: { day: string; sub: string; items: { t: string; done?: boolean }[]; today?: boolean }[] = [
  { day: "Pazartesi", sub: "30 Kas", items: [{ t: "Sprint planı", done: true }, { t: "Sabah koşusu", done: true }] },
  { day: "Salı", sub: "1 Ara", items: [{ t: "Retro notları", done: true }, { t: "30 sayfa oku" }] },
  { day: "Çarşamba", sub: "2 Ara", items: [{ t: "1:1 görüşme", done: true }] },
  { day: "Perşembe", sub: "3 Ara", items: [{ t: "Sabah koşusu", done: true }], today: true },
  { day: "Cuma", sub: "4 Ara", items: [{ t: "Demo provası" }] },
  { day: "Cumartesi", sub: "5 Ara", items: [{ t: "Annemi ara" }] },
  { day: "Pazar", sub: "6 Ara", items: [{ t: "Haftalık özet" }] },
  { day: "Gün belirsiz", sub: "", items: [{ t: "Kitap listesi" }] },
];

function Plans({ frame, moved }: { frame: number; moved: boolean }) {
  const lifted = frame === 5 || frame === 6;
  const dragPos = moved ? { x: COL(0) + 6, y: DAY_Y[1] + ITEM_Y(1) } : { x: COL(3) + 6, y: DAY_Y[0] + ITEM_Y(1) };
  const landed = frame >= 7;
  const counts = (i: number) => {
    const items = WEEK[i].items.length + ((i === 3 && !landed) || (i === 4 && landed) ? 1 : 0);
    const done = WEEK[i].items.filter((x) => x.done).length;
    return `${done}/${items}`;
  };
  return (
    <div className="px-[14px] pt-[7px]">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold">Planlar</p>
        <div className="flex items-center gap-[2px]">
          {["Hafta", "Ay", "Yıl", "Rutin"].map((p, i) => (
            <span key={p} className="rounded-full px-[6px] py-[2px]" style={i === 0 ? { background: G[900], color: "#fff" } : { color: G[500] }}>
              {p}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-[6px] flex items-center gap-[4px]">
        <span className="rounded-[3px] border px-[3px]" style={{ borderColor: G[300], color: G[500] }}>
          ‹
        </span>
        <span className="rounded-[3px] border px-[3px]" style={{ borderColor: G[300], color: G[500] }}>
          ›
        </span>
        <span className="ml-[3px] font-medium" style={{ color: G[700] }}>
          30 Kas – 6 Ara
        </span>
        <span className="text-[6px]" style={{ color: G[400] }}>
          5/9 tamamlandı
        </span>
      </div>

      {WEEK.map((d, i) => {
        const c = i % 4;
        const r = Math.floor(i / 4);
        return (
          <div
            key={d.day}
            className="absolute rounded-[7px] border px-[6px] py-[4px]"
            style={{ left: COL(c), top: DAY_Y[r], width: 99, height: 76, borderColor: d.today ? G[400] : G[200], background: d.today ? "rgba(243,244,246,0.5)" : undefined }}
          >
            <div className="flex items-baseline justify-between">
              <span className="font-medium" style={{ color: G[700] }}>
                {d.day}
              </span>
              <span className="text-[5.5px]" style={{ color: G[400] }}>
                {d.sub}
                {d.sub ? " · " : ""}
                {counts(i)}
              </span>
            </div>
            {d.items.map((it, k) => (
              <div key={it.t} className="absolute left-[6px] flex items-center gap-[4px]" style={{ top: ITEM_Y(k) }}>
                <Check done={!!it.done} size={7} />
                <span className="text-[6.5px]" style={{ color: it.done ? G[400] : G[700], textDecoration: it.done ? "line-through" : undefined }}>
                  {it.t}
                </span>
              </div>
            ))}
          </div>
        );
      })}

      {/* The item being moved: Thursday → Friday. */}
      <div
        className="absolute z-10 flex w-[88px] items-center gap-[4px] rounded-[4px] px-[2px] py-[1px] transition-all duration-700 ease-out"
        style={{
          left: dragPos.x - 1,
          top: dragPos.y,
          background: lifted ? "#fff" : "transparent",
          boxShadow: lifted ? "0 6px 14px rgba(0,0,0,0.18)" : "none",
          transform: lifted ? "rotate(-2deg)" : undefined,
        }}
      >
        <Check done={false} size={7} />
        <span className="text-[6.5px]" style={{ color: G[700] }}>
          Kod inceleme
        </span>
      </div>
    </div>
  );
}

function Palette() {
  const results = [
    { kind: "Not", t: "Sprint notları" },
    { kind: "Görev", t: "Sprint retrosunu hazırla" },
    { kind: "Klasör", t: "Sprint arşivi" },
    { kind: "Pano", t: "İş" },
  ];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-30" style={{ background: "rgba(0,0,0,0.5)" }}>
      <motion.div
        initial={{ y: -6, opacity: 0.6 }}
        animate={{ y: 0, opacity: 1 }}
        className="absolute left-[80px] right-[80px] top-[36px] overflow-hidden rounded-[8px] border bg-white"
        style={{ borderColor: G[200], boxShadow: "0 20px 40px rgba(0,0,0,0.3)" }}
      >
        <div className="flex h-[22px] items-center border-b px-[9px] text-[7.5px]" style={border}>
          <Typed text="sprint" active speed={110} start={350} />
          <span className="ml-[1px] h-[9px] w-px animate-pulse" style={{ background: G[900] }} />
        </div>
        <div className="py-[2px]">
          {results.map((r, i) => (
            <motion.div
              key={r.t}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 + i * 0.1 }}
              className="flex h-[15px] items-center gap-[5px] px-[9px]"
              style={{ background: i === 0 ? G[100] : undefined }}
            >
              <span className="w-[24px] shrink-0 text-[6px]" style={{ color: G[400] }}>
                {r.kind}
              </span>
              <span className="truncate">{r.t}</span>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------------------------------------------------------------- Phone */

/** The same web app on a phone: the nav collapses, stats go two-up, the theme switch floats. */
function Phone({ added, ticked, moved }: { added: boolean; ticked: boolean; moved: boolean }) {
  return (
    <div className="relative h-full w-full overflow-hidden text-[8px]" style={{ background: G[50], color: G[900] }}>
      <div className="flex h-[20px] items-center justify-between px-[16px] text-[8px] font-semibold">
        <span>9:41</span>
        <span className="flex items-center gap-[3px]">
          <FiWifi size={8} />
          <Battery w={11} />
        </span>
      </div>

      <div className="flex items-center justify-between border-b px-[12px] py-[8px]" style={border}>
        <span className="text-[12px] font-semibold">agenda</span>
        <span style={{ color: G[500] }}>Çıkış</span>
      </div>

      <div className="px-[10px] pt-[8px]">
        <div className="flex items-center gap-[6px]">
          <span className={`${box} flex h-[20px] flex-1 items-center px-[6px] text-[7px]`} style={{ borderColor: G[300], color: G[400] }}>
            Tüm panolarda ara...
          </span>
          <span className="rounded-full px-[7px] py-[4px] text-[7px] text-white" style={{ background: G[900] }}>
            + Yeni Pano
          </span>
        </div>
        <div className="mt-[6px] truncate rounded-[5px] border px-[6px] py-[4px] text-[7px]" style={{ borderColor: PINK[300], background: PINK[50], color: PINK[800] }}>
          📌 Annemin doğum günü — 2 gün sonra
        </div>

        <div className="mt-[6px] grid grid-cols-2 gap-[5px]">
          {stats(added, ticked).map((s) => (
            <div key={s.label} className="rounded-[8px] border p-[6px]" style={border}>
              <div className="text-[13px] font-semibold leading-none">{s.value}</div>
              <div className="mt-[3px] text-[6.5px]" style={{ color: G[500] }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-[6px] rounded-[8px] border px-[8px] py-[5px]" style={border}>
          <div className="mb-[2px] flex items-center justify-between">
            <span className="font-medium" style={{ color: G[500] }}>
              Bugün
            </span>
            <span className="text-[6.5px]" style={{ color: G[400] }}>
              3 Ara Per
            </span>
          </div>
          <AgendaList rows={todayRows(added, ticked, moved)} size={7.5} />
        </div>
      </div>

      {/* Theme switch, floating bottom-right like in the app. */}
      <span className="absolute bottom-[14px] right-[12px] flex h-[26px] w-[26px] items-center justify-center rounded-full border bg-white/80 shadow-lg" style={border}>
        <FiMoon size={10} />
      </span>
    </div>
  );
}
