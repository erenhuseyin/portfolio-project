import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { CalendarEvent } from "@/lib/motun/types";
import { EVENT_KIND_COLOR, EVENT_KIND_DOT } from "@/lib/motun/types";
import {
  monthStart,
  addMonths,
  addDays,
  localDateString,
  buildMonthGrid,
  formatMonthTR,
  formatDateTR,
  effectiveEventDate,
  daysBetween,
} from "@/lib/motun/date";
import CalendarDayPanel from "@/components/motun/calendar-day-panel";

const MONTH_RE = /^\d{4}-\d{2}$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const WEEKDAY_HEADERS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

/** Bir olayın [startStr, endStr] penceresine düşen tarihleri (recurring çözülmüş). */
function occurrencesInWindow(ev: CalendarEvent, startStr: string, endStr: string): string[] {
  if (!ev.recurring_yearly) {
    return ev.event_date >= startStr && ev.event_date <= endStr ? [ev.event_date] : [];
  }
  const m = Number(ev.event_date.slice(5, 7));
  const d = Number(ev.event_date.slice(8, 10));
  const startYear = Number(startStr.slice(0, 4));
  const endYear = Number(endStr.slice(0, 4));
  const years = startYear === endYear ? [startYear] : [startYear, endYear];
  const out: string[] = [];
  for (const y of years) {
    const cand = new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
    if (cand >= startStr && cand <= endStr) out.push(cand);
  }
  return out;
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; day?: string }>;
}) {
  const sp = await searchParams;
  const monthKey = sp.month && MONTH_RE.test(sp.month) ? sp.month : monthStart().slice(0, 7);
  const monthStartStr = `${monthKey}-01`;
  const selectedDay = sp.day && DAY_RE.test(sp.day) ? sp.day : null;

  const grid = buildMonthGrid(monthStartStr);
  const gridStart = grid[0].date;
  const gridEnd = grid[grid.length - 1].date;
  const today = localDateString();

  const supabase = await createClient();
  const [{ data: eventData }, { data: dueTodos }, { data: dueItems }] = await Promise.all([
    supabase.from("calendar_events").select("*").is("deleted_at", null).order("event_date", { ascending: true }),
    supabase
      .from("todo_items")
      .select("due_date")
      .is("deleted_at", null)
      .not("due_date", "is", null)
      .gte("due_date", gridStart)
      .lte("due_date", gridEnd),
    supabase
      .from("plan_items")
      .select("target_date")
      .is("deleted_at", null)
      .not("target_date", "is", null)
      .gte("target_date", gridStart)
      .lte("target_date", gridEnd),
  ]);

  const events = (eventData ?? []) as CalendarEvent[];

  const eventsByDay = new Map<string, CalendarEvent[]>();
  for (const ev of events) {
    for (const date of occurrencesInWindow(ev, gridStart, gridEnd)) {
      const list = eventsByDay.get(date) ?? [];
      list.push(ev);
      eventsByDay.set(date, list);
    }
  }

  const overlayCount = new Map<string, number>();
  for (const row of (dueTodos ?? []) as { due_date: string }[]) {
    overlayCount.set(row.due_date, (overlayCount.get(row.due_date) ?? 0) + 1);
  }
  for (const row of (dueItems ?? []) as { target_date: string }[]) {
    overlayCount.set(row.target_date, (overlayCount.get(row.target_date) ?? 0) + 1);
  }

  const prevMonth = addMonths(monthStartStr, -1).slice(0, 7);
  const nextMonth = addMonths(monthStartStr, 1).slice(0, 7);

  // Yaklaşanlar: bugünden itibaren 60 gün.
  const windowEnd = addDays(today, 60);
  const upcoming = events
    .map((ev) => ({ ev, date: effectiveEventDate(ev.event_date, ev.recurring_yearly, today) }))
    .filter(({ date }) => date >= today && date <= windowEnd)
    .sort((a, b) => a.date.localeCompare(b.date));

  const dayEvents = selectedDay
    ? events.filter((ev) => occurrencesInWindow(ev, selectedDay, selectedDay).length > 0)
    : [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Takvim</h1>
        <div className="flex items-center gap-3">
          <Link
            href={`/motun/calendar?month=${prevMonth}`}
            className="rounded-md border border-gray-300 dark:border-white/10 px-3 py-1.5 text-sm text-gray-500 dark:text-white/50 hover:text-gray-900 dark:hover:text-white transition"
          >
            ‹
          </Link>
          <span className="text-sm font-medium text-gray-700 dark:text-white/70">{formatMonthTR(monthStartStr)}</span>
          <Link
            href={`/motun/calendar?month=${nextMonth}`}
            className="rounded-md border border-gray-300 dark:border-white/10 px-3 py-1.5 text-sm text-gray-500 dark:text-white/50 hover:text-gray-900 dark:hover:text-white transition"
          >
            ›
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-gray-200 dark:border-white/10 bg-gray-200 dark:bg-white/10 text-sm">
        {WEEKDAY_HEADERS.map((w) => (
          <div key={w} className="bg-white dark:bg-gray-900 px-2 py-1.5 text-center text-[11px] font-medium text-gray-400 dark:text-white/30">
            {w}
          </div>
        ))}
        {grid.map((cell) => {
          const cellEvents = eventsByDay.get(cell.date) ?? [];
          const overlay = overlayCount.get(cell.date) ?? 0;
          const isToday = cell.date === today;
          const isSelected = cell.date === selectedDay;
          return (
            <Link
              key={cell.date}
              scroll={false}
              href={`/motun/calendar?month=${cell.inMonth ? monthKey : cell.date.slice(0, 7)}&day=${cell.date}`}
              className={`flex min-h-[52px] sm:min-h-[76px] flex-col items-center sm:items-stretch gap-1 bg-white dark:bg-gray-900 p-1 sm:p-1.5 transition hover:bg-gray-50 dark:hover:bg-white/5 ${
                cell.inMonth ? "" : "opacity-40"
              } ${isSelected ? "ring-1 ring-inset ring-gray-500 dark:ring-white/40" : ""}`}
            >
              <span
                className={`text-[11px] ${
                  isToday
                    ? "flex h-5 w-5 items-center justify-center rounded-full bg-gray-900 dark:bg-white text-white dark:text-gray-900"
                    : "text-gray-400 dark:text-white/30"
                }`}
              >
                {Number(cell.date.slice(8, 10))}
              </span>
              {/* Phones: colored dots (titles are unreadable at this width); the selected day's
                  list below the grid shows the details. sm+: titled chips as before. */}
              {(cellEvents.length > 0 || overlay > 0) && (
                <span className="flex flex-wrap justify-center gap-0.5 sm:hidden" aria-hidden>
                  {cellEvents.slice(0, 3).map((ev) => (
                    <span key={ev.id} className={`h-1.5 w-1.5 rounded-full ${EVENT_KIND_DOT[ev.kind]}`} />
                  ))}
                  {overlay > 0 && <span className="h-1.5 w-1.5 rounded-full bg-gray-400 dark:bg-white/40" />}
                </span>
              )}
              {cellEvents.slice(0, 3).map((ev) => (
                <span
                  key={ev.id}
                  className={`hidden sm:block truncate rounded px-1 py-0.5 text-[10px] ${EVENT_KIND_COLOR[ev.kind]}`}
                >
                  {ev.recurring_yearly ? "🔁 " : ""}
                  {ev.title}
                </span>
              ))}
              {cellEvents.length > 3 && (
                <span className="hidden sm:block text-[10px] text-gray-400 dark:text-white/30">+{cellEvents.length - 3}</span>
              )}
              {overlay > 0 && (
                <span className="hidden sm:block mt-auto text-[10px] text-gray-400 dark:text-white/30">• {overlay} görev/hedef</span>
              )}
            </Link>
          );
        })}
      </div>

      {selectedDay && <CalendarDayPanel date={selectedDay} events={dayEvents} />}

      <div className="mt-8">
        <h2 className="text-sm font-medium text-gray-500 dark:text-white/50 mb-2">Yaklaşanlar (60 gün)</h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-white/30">Yaklaşan özel gün yok.</p>
        ) : (
          <div className="flex flex-col divide-y divide-gray-100 dark:divide-white/5">
            {upcoming.map(({ ev, date }) => {
              const inDays = daysBetween(today, date);
              return (
                <Link
                  key={`${ev.id}-${date}`}
                  href={`/motun/calendar?month=${date.slice(0, 7)}&day=${date}`}
                  className="flex items-center justify-between gap-2 py-2 text-sm hover:text-gray-900 dark:hover:text-white transition"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] ${EVENT_KIND_COLOR[ev.kind]}`}>
                      {ev.recurring_yearly ? "🔁 " : ""}
                      {ev.title}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-gray-400 dark:text-white/30">
                    {formatDateTR(date)} · {inDays === 0 ? "bugün" : `${inDays} gün`}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
