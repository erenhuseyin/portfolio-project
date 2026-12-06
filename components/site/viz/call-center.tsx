"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiCheck, FiPhoneCall, FiPhoneIncoming, FiPhoneOff } from "react-icons/fi";
import { useSite } from "../site-provider";
import { DemoCard } from "./demo-card";
import FlowRail from "./flow-rail";
import { formatTry } from "./use-flow";

// Fictional callers; amounts and counts are made up for the demo.
const CALLERS = [
  { name: "Ayşe Yılmaz", phone: "0532 *** ** 17", donations: 3, total: 4500, help: 2, sms: 2, tickets: 0 },
  { name: "Mehmet Kaya", phone: "0544 *** ** 82", donations: 7, total: 12750, help: 0, sms: 5, tickets: 1 },
  { name: "Zeynep Demir", phone: "0505 *** ** 39", donations: 1, total: 750, help: 4, sms: 1, tickets: 0 },
];

type Caller = (typeof CALLERS)[number];
type Stage = "idle" | "ringing" | "answered" | "ticket" | "closed";

// Each row is answered by a different service; they come back at different times (parallel Feign calls).
const ROWS = [
  { key: "donations", service: "accounting", delay: 450 },
  { key: "help", service: "social-help", delay: 1150 },
  { key: "sms", service: "notification", delay: 750 },
  { key: "tickets", service: "call-center", delay: 950 },
] as const;
type RowKey = (typeof ROWS)[number]["key"];

const T = {
  tr: {
    simulate: "Arama simüle et",
    incoming: "Gelen arama",
    idle: "Hat boşta",
    answer: "Cevapla",
    hangup: "Kapat",
    again: "Yeni arama",
    loading: "yükleniyor…",
    rows: { donations: "Bağışlar", help: "Sosyal yardım", sms: "Bildirimler", tickets: "Talepler" },
    value: {
      donations: (c: Caller, lang: "tr" | "en") => `${c.donations} bağış · ${formatTry(c.total, lang)}`,
      help: (c: Caller) => (c.help ? `${c.help} gıda kolisi` : "Kayıt yok"),
      sms: (c: Caller) => `${c.sms} SMS (30 gün)`,
      tickets: (n: number) => (n ? `${n} açık talep` : "Açık talep yok"),
    },
    ticketOpened: (id: number) => `Talep #${id} açıldı`,
    steps: ["Çalıyor", "Cevaplandı", "Talep", "Kapandı"],
  },
  en: {
    simulate: "Simulate a call",
    incoming: "Incoming call",
    idle: "Line idle",
    answer: "Answer",
    hangup: "Hang up",
    again: "New call",
    loading: "loading…",
    rows: { donations: "Donations", help: "Social aid", sms: "Notifications", tickets: "Tickets" },
    value: {
      donations: (c: Caller, lang: "tr" | "en") => `${c.donations} gifts · ${formatTry(c.total, lang)}`,
      help: (c: Caller) => (c.help ? `${c.help} food parcels` : "No record"),
      sms: (c: Caller) => `${c.sms} SMS (30 days)`,
      tickets: (n: number) => (n ? `${n} open ticket${n > 1 ? "s" : ""}` : "No open tickets"),
    },
    ticketOpened: (id: number) => `Ticket #${id} opened`,
    steps: ["Ringing", "Answered", "Ticket", "Closed"],
  },
};

const STEP_OF: Record<Stage, number> = { idle: -1, ringing: 0, answered: 1, ticket: 2, closed: 3 };

/** CRM call-center demo: an incoming call pops the caller's record, filled in by several services. */
export default function CallCenterDemo() {
  const { lang } = useSite();
  const t = T[lang];
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<Stage>("idle");
  const [callNo, setCallNo] = useState(0);
  const [loaded, setLoaded] = useState<Record<RowKey, boolean>>({ donations: false, help: false, sms: false, tickets: false });
  const [ticketId, setTicketId] = useState(1041);
  const [hasTicket, setHasTicket] = useState(false);
  const timers = useRef<number[]>([]);

  const caller = CALLERS[callNo % CALLERS.length];
  const tickets = caller.tickets + (hasTicket ? 1 : 0);

  const clear = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);
  useEffect(() => clear, [clear]);

  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, reduce ? 0 : ms));

  const ring = () => {
    clear();
    if (stage !== "idle") setCallNo((n) => n + 1);
    setLoaded({ donations: false, help: false, sms: false, tickets: false });
    setHasTicket(false);
    setStage("ringing");
    ROWS.forEach((row) => later(row.delay, () => setLoaded((l) => ({ ...l, [row.key]: true }))));
  };

  const answer = () => {
    setStage("answered");
    later(1100, () => {
      setTicketId((id) => id + 1);
      setHasTicket(true);
      setStage("ticket");
    });
  };

  const hangup = () => {
    clear();
    setStage("closed");
  };

  const live = stage !== "idle";
  const allLoaded = ROWS.every((r) => loaded[r.key]);

  const value = (key: RowKey) =>
    key === "donations" ? t.value.donations(caller, lang) : key === "tickets" ? t.value.tickets(tickets) : t.value[key](caller);

  return (
    <DemoCard>
      <div className="overflow-hidden rounded-lg border border-bp-line bg-bp-bg text-sm">
        {/* Call bar: what the WebSocket push shows the agent. */}
        <div className="flex min-h-[3.25rem] items-center gap-2.5 border-b border-bp-line bg-bp-surface px-3 py-2">
          <span
            className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
              stage === "ringing" ? "bg-bp-accent/15 text-bp-accent" : live && stage !== "closed" ? "bg-bp-java/15 text-bp-java" : "bg-bp-line/40 text-bp-muted"
            }`}
            aria-hidden
          >
            {stage === "ringing" && !reduce && (
              <motion.span
                className="absolute inset-0 rounded-full border border-bp-accent"
                initial={{ scale: 1, opacity: 0.8 }}
                animate={{ scale: 1.6, opacity: 0 }}
                transition={{ duration: 1.1, repeat: Infinity }}
              />
            )}
            {stage === "closed" ? <FiPhoneOff size={14} /> : stage === "ringing" ? <FiPhoneIncoming size={14} /> : <FiPhoneCall size={14} />}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="text-[11px] uppercase tracking-wider text-bp-muted">{live ? t.incoming : t.idle}</div>
            <div className="truncate font-plex-mono text-xs tabular-nums">{live ? caller.phone : "—"}</div>
          </div>
          {stage === "idle" || stage === "closed" ? (
            <button type="button" onClick={ring} className="tap shrink-0 rounded-md bg-bp-accent px-3 py-1.5 text-xs font-semibold text-bp-on-accent">
              {stage === "idle" ? t.simulate : t.again}
            </button>
          ) : stage === "ringing" ? (
            <button
              type="button"
              onClick={answer}
              disabled={!allLoaded}
              className="tap shrink-0 rounded-md bg-bp-java px-3 py-1.5 text-xs font-semibold text-bp-bg disabled:opacity-40"
            >
              {t.answer}
            </button>
          ) : (
            <button type="button" onClick={hangup} className="tap shrink-0 rounded-md border border-bp-design px-3 py-1.5 text-xs font-semibold text-bp-design">
              {t.hangup}
            </button>
          )}
        </div>

        {/* Caller record: one row per service, fixed height so the card never grows. */}
        <div className="px-3 py-2.5">
          <div className="mb-1.5 h-5 truncate text-sm font-medium">{live ? caller.name : ""}</div>
          <ul className="space-y-1.5" aria-live="polite">
            {ROWS.map((row) => {
              const ready = live && loaded[row.key];
              return (
                <li key={row.key} className="flex items-center gap-2 text-xs">
                  <span className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center ${ready ? "text-bp-java" : "text-bp-muted"}`} aria-hidden>
                    {ready ? (
                      <FiCheck size={12} />
                    ) : live ? (
                      <motion.span
                        className="h-1.5 w-1.5 rounded-full bg-bp-accent"
                        animate={reduce ? undefined : { opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 0.9, repeat: Infinity }}
                      />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-bp-line" />
                    )}
                  </span>
                  <span className="w-[5.5rem] shrink-0 text-bp-muted min-[400px]:w-24">{t.rows[row.key]}</span>
                  <span className={`min-w-0 flex-1 truncate ${ready ? "text-bp-fg" : "text-bp-muted"}`}>
                    {ready ? value(row.key) : live ? t.loading : "—"}
                  </span>
                  <span className="hidden shrink-0 font-plex-mono text-[10px] text-bp-muted/80 min-[440px]:inline">{row.service}</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 flex h-4 items-center gap-1 text-[11px] text-bp-java" aria-live="polite">
            {hasTicket && (
              <>
                <FiCheck aria-hidden /> {t.ticketOpened(ticketId)}
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3">
        <FlowRail nodes={t.steps} active={STEP_OF[stage]} done={stage === "closed"} />
      </div>
    </DemoCard>
  );
}
