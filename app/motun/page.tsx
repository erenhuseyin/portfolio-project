import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Board, CalendarEvent, PlanItem } from "@/lib/motun/types";
import {
  localDateString,
  weekStart,
  addDays,
  weekdayOffset,
  effectiveEventDate,
  daysBetween,
  formatDateTR,
} from "@/lib/motun/date";
import { sanitizeIlikeQuery } from "@/lib/motun/search";
import BoardCard from "@/components/motun/board-card";
import QuickCapture from "@/components/motun/quick-capture";
import UpcomingAlerts from "@/components/motun/upcoming-alerts";

type SearchParams = { q?: string };
type JoinedRow = {
  id: string;
  title: string;
  board_id: string;
  boards: { title: string } | { title: string }[] | null;
};

const boardTitleOf = (row: JoinedRow) =>
  (Array.isArray(row.boards) ? row.boards[0]?.title : row.boards?.title) ?? "";

export default async function MotunHome({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { q } = await searchParams;
  const supabase = await createClient();

  if (q) {
    const safeQ = sanitizeIlikeQuery(q);
    const [entryResults, todoResults] = await Promise.all([
      safeQ
        ? supabase
            .from("entries")
            .select("id, title, board_id, boards(title)")
            .is("deleted_at", null)
            .ilike("title", `%${safeQ}%`)
            .limit(20)
        : Promise.resolve({ data: [] }),
      safeQ
        ? supabase
            .from("todo_items")
            .select("id, title, board_id, boards(title)")
            .is("deleted_at", null)
            .ilike("title", `%${safeQ}%`)
            .limit(20)
        : Promise.resolve({ data: [] }),
    ]);

    return (
      <div>
        <SearchBox q={q} />
        <div className="mt-6 flex flex-col gap-2">
          {[...((entryResults.data ?? []) as JoinedRow[]), ...((todoResults.data ?? []) as JoinedRow[])]
            .length === 0 ? (
            <p className="text-sm text-gray-400 dark:text-white/30 text-center py-16">
              &quot;{q}&quot; için sonuç yok.
            </p>
          ) : (
            <>
              {(entryResults.data as JoinedRow[] | null)?.map((row) => (
                <Link
                  key={`entry-${row.id}`}
                  href={`/motun/boards/${row.board_id}/entries/${row.id}`}
                  className="rounded-lg border border-gray-200 dark:border-white/10 px-4 py-2 text-sm hover:border-gray-300 dark:hover:border-white/20 transition"
                >
                  <span className="text-gray-900 dark:text-white">{row.title}</span>
                  <span className="ml-2 text-gray-400 dark:text-white/30">— {boardTitleOf(row)}</span>
                </Link>
              ))}
              {(todoResults.data as JoinedRow[] | null)?.map((row) => (
                <Link
                  key={`todo-${row.id}`}
                  href={`/motun/boards/${row.board_id}/todos/${row.id}`}
                  className="rounded-lg border border-gray-200 dark:border-white/10 px-4 py-2 text-sm hover:border-gray-300 dark:hover:border-white/20 transition"
                >
                  <span className="text-gray-900 dark:text-white">{row.title}</span>
                  <span className="ml-2 text-gray-400 dark:text-white/30">— {boardTitleOf(row)}</span>
                </Link>
              ))}
            </>
          )}
        </div>
      </div>
    );
  }

  const today = localDateString();
  const weekAheadStr = localDateString(new Date(), 7);
  const sevenDaysAgoIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const weekStartStr = weekStart();
  const nextWeekStartStr = addDays(weekStartStr, 7);
  const todayOffset = weekdayOffset(today);

  const [
    { data: boards },
    { data: entryCounts },
    { data: todoCounts },
    { data: upcoming },
    { data: recent },
    { count: weekNoteCount },
    { data: weekPlanRows },
    { data: eventData },
  ] = await Promise.all([
    supabase
      .from("boards")
      .select("*")
      .is("deleted_at", null)
      .order("pinned", { ascending: false })
      .order("updated_at", { ascending: false }),
    supabase.from("entries").select("board_id").is("deleted_at", null),
    supabase.from("todo_items").select("board_id, done").is("deleted_at", null),
    supabase
      .from("todo_items")
      .select("id, title, board_id, due_date, boards(title)")
      .is("deleted_at", null)
      .eq("done", false)
      .not("due_date", "is", null)
      .lte("due_date", weekAheadStr)
      .order("due_date", { ascending: true })
      .limit(8),
    supabase
      .from("entries")
      .select("id, title, board_id, boards(title)")
      .is("deleted_at", null)
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("entries")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .gte("updated_at", sevenDaysAgoIso),
    // This week's items come embedded with the plan row, so there's no second round-trip.
    supabase
      .from("plans")
      .select("id, period_start, plan_items(*)")
      .eq("period_type", "week")
      .in("period_start", [weekStartStr, nextWeekStartStr])
      .is("deleted_at", null)
      .is("plan_items.deleted_at", null)
      .order("position", { referencedTable: "plan_items", ascending: true }),
    supabase.from("calendar_events").select("*").is("deleted_at", null),
  ]);

  const countFor = (boardId: string, rows: { board_id: string }[] | null) =>
    (rows ?? []).filter((r) => r.board_id === boardId).length;

  const upcomingRows = (upcoming ?? []) as (JoinedRow & { due_date: string })[];
  const recentRows = (recent ?? []) as JoinedRow[];
  const boardList = (boards ?? []) as Board[];
  const openTaskCount = ((todoCounts ?? []) as { done: boolean }[]).filter((t) => !t.done).length;

  const overdue = upcomingRows.filter((r) => r.due_date < today);
  const dueToday = upcomingRows.filter((r) => r.due_date === today);
  const dueSoon = upcomingRows.filter((r) => r.due_date > today);

  // Bu haftanın planı + bugünün maddeleri
  const weekPlans = (weekPlanRows ?? []) as { id: string; period_start: string; plan_items: PlanItem[] | null }[];
  const thisWeekPlan = weekPlans.find((p) => p.period_start === weekStartStr) ?? null;
  const nextWeekPlanExists = weekPlans.some((p) => p.period_start === nextWeekStartStr);

  const weekItems: PlanItem[] = thisWeekPlan?.plan_items ?? [];
  const todayPlanItems = weekItems.filter((i) => i.day_offset === todayOffset);
  const weekDone = weekItems.filter((i) => i.done).length;
  const weekUndone = weekItems.length - weekDone;

  // Takvim: bugün + yaklaşan uyarılar
  const events = (eventData ?? []) as CalendarEvent[];
  const resolvedEvents = events.map((ev) => ({
    ev,
    date: effectiveEventDate(ev.event_date, ev.recurring_yearly, today),
  }));
  const todayEvents = resolvedEvents.filter((r) => r.date === today);
  const alertEvents = resolvedEvents
    .filter((r) => {
      const d = daysBetween(today, r.date);
      return d >= 0 && d <= r.ev.remind_days_before;
    })
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(({ ev, date }) => ({
      key: `evt-${ev.id}-${date}`,
      title: ev.title,
      recurring: ev.recurring_yearly,
      inDays: daysBetween(today, date),
      dateLabel: formatDateTR(date),
      href: `/motun/calendar?month=${date.slice(0, 7)}&day=${date}`,
    }));

  const daysLeftInWeek = 6 - todayOffset;
  const nudges: { key: string; text: string; href: string }[] = [];
  if (thisWeekPlan && weekUndone > 0 && daysLeftInWeek <= 2) {
    nudges.push({
      key: `week-undone:${weekStartStr}`,
      text: `Bu haftanın planında ${weekUndone} tamamlanmamış madde, hafta bitmesine ${daysLeftInWeek === 0 ? "bugün" : `${daysLeftInWeek} gün`}`,
      href: "/motun/plans?period=week",
    });
  }
  if (!nextWeekPlanExists && todayOffset >= 4) {
    nudges.push({
      key: `next-week-empty:${nextWeekStartStr}`,
      text: "Gelecek hafta için henüz plan yok",
      href: `/motun/plans?period=week&start=${nextWeekStartStr}`,
    });
  }

  const todayAgenda = [
    ...todayPlanItems.map((i) => ({ key: `p-${i.id}`, kind: "Plan", label: i.body, done: i.done, href: "/motun/plans?period=week" })),
    ...todayEvents.map((r) => ({ key: `e-${r.ev.id}`, kind: "Takvim", label: r.ev.title, done: false, href: `/motun/calendar?month=${today.slice(0, 7)}&day=${today}` })),
    ...overdue.map((r) => ({ key: `t-${r.id}`, kind: "Gecikmiş", label: r.title, done: false, href: `/motun/boards/${r.board_id}/todos/${r.id}` })),
    ...dueToday.map((r) => ({ key: `t-${r.id}`, kind: "Görev", label: r.title, done: false, href: `/motun/boards/${r.board_id}/todos/${r.id}` })),
  ];

  const stats = [
    { label: "Pano", value: String(boardList.length) },
    { label: "Not", value: String((entryCounts ?? []).length) },
    { label: "Açık görev", value: String(openTaskCount) },
    { label: "Bu hafta not", value: String(weekNoteCount ?? 0) },
    { label: "Bu hafta plan", value: weekItems.length ? `${weekDone}/${weekItems.length}` : "—" },
  ];

  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-4">
        <SearchBox q={q} />
        <Link
          href="/motun/boards/new"
          className="shrink-0 text-sm rounded-full bg-gray-900 dark:bg-white/10 text-white px-4 py-1.5 hover:bg-gray-950 dark:hover:bg-white/20 transition"
        >
          + Yeni Pano
        </Link>
      </div>

      <UpcomingAlerts events={alertEvents} nudges={nudges} />

      {boardList.length > 0 && (
        <div className="mb-4">
          <QuickCapture boards={boardList.map((b) => ({ id: b.id, title: b.title }))} />
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-gray-200 dark:border-white/10 p-3">
            <div className="text-2xl font-semibold text-gray-900 dark:text-white">{s.value}</div>
            <div className="mt-0.5 text-xs text-gray-500 dark:text-white/50">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="mb-6 rounded-xl border border-gray-200 dark:border-white/10 p-4">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-sm font-medium text-gray-500 dark:text-white/50">Bugün</h2>
          <span className="text-xs text-gray-400 dark:text-white/30">{formatDateTR(today)}</span>
        </div>
        {todayAgenda.length === 0 ? (
          <p className="py-1.5 text-sm text-gray-400 dark:text-white/30">Bugün için planlanmış bir şey yok.</p>
        ) : (
          <div className="flex flex-col divide-y divide-gray-100 dark:divide-white/5">
            {todayAgenda.map((row) => (
              <Link
                key={row.key}
                href={row.href}
                className="flex items-center gap-2 py-1.5 text-sm hover:text-gray-900 dark:hover:text-white transition"
              >
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] ${
                    row.kind === "Gecikmiş"
                      ? "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-300"
                      : "bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-white/50"
                  }`}
                >
                  {row.kind}
                </span>
                <span
                  className={`truncate ${
                    row.done
                      ? "line-through text-gray-400 dark:text-white/30"
                      : "text-gray-700 dark:text-white/70"
                  }`}
                >
                  {row.label}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <SummaryBox title="Yaklaşan görevler">
          {upcomingRows.length === 0 ? (
            <p className="py-1.5 text-sm text-gray-400 dark:text-white/30">Yaklaşan görev yok 🎉</p>
          ) : (
            <>
              <TaskGroup rows={overdue} label="Gecikmiş" overdue />
              <TaskGroup rows={dueToday} label="Bugün" />
              <TaskGroup rows={dueSoon} label="Bu hafta" />
            </>
          )}
        </SummaryBox>

        <SummaryBox title="Son düzenlenen notlar">
          {recentRows.length === 0 ? (
            <p className="py-1.5 text-sm text-gray-400 dark:text-white/30">Henüz not yok.</p>
          ) : (
            recentRows.map((row) => (
              <Link
                key={row.id}
                href={`/motun/boards/${row.board_id}/entries/${row.id}`}
                className="flex items-center justify-between gap-2 py-1.5 text-sm hover:text-gray-900 dark:hover:text-white transition"
              >
                <span className="truncate text-gray-700 dark:text-white/70">{row.title}</span>
                <span className="text-xs shrink-0 text-gray-400 dark:text-white/30">
                  {boardTitleOf(row)}
                </span>
              </Link>
            ))
          )}
        </SummaryBox>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {((boards ?? []) as Board[]).length > 0 ? (
          (boards as Board[]).map((board) => (
            <BoardCard
              key={board.id}
              board={board}
              count={countFor(board.id, entryCounts) + countFor(board.id, todoCounts)}
            />
          ))
        ) : (
          <p className="col-span-full text-sm text-gray-400 dark:text-white/30 text-center py-16">
            Henüz pano yok. Sağ üstten yeni bir pano oluşturabilirsin.
          </p>
        )}
      </div>
    </div>
  );
}

function SummaryBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-white/10 p-4">
      <h2 className="text-sm font-medium text-gray-500 dark:text-white/50 mb-1">{title}</h2>
      <div className="flex flex-col divide-y divide-gray-100 dark:divide-white/5">{children}</div>
    </div>
  );
}

function TaskGroup({
  rows,
  label,
  overdue = false,
}: {
  rows: (JoinedRow & { due_date: string })[];
  label: string;
  overdue?: boolean;
}) {
  if (rows.length === 0) return null;
  const dateClass = overdue ? "text-red-500" : "text-gray-400 dark:text-white/30";

  return (
    <div className="py-1.5">
      <div className={`mb-1 text-[11px] font-medium ${dateClass}`}>{label}</div>
      <div className="flex flex-col gap-1">
        {rows.map((row) => (
          <Link
            key={row.id}
            href={`/motun/boards/${row.board_id}/todos/${row.id}`}
            className="flex items-center justify-between gap-2 text-sm hover:text-gray-900 dark:hover:text-white transition"
          >
            <span className="truncate text-gray-700 dark:text-white/70">{row.title}</span>
            <span className={`shrink-0 text-xs ${dateClass}`}>{row.due_date}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function SearchBox({ q }: { q?: string }) {
  return (
    <form method="get" action="/motun" className="flex-1">
      <input
        type="text"
        name="q"
        defaultValue={q ?? ""}
        placeholder="Tüm panolarda ara..."
        className="w-full rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
      />
    </form>
  );
}
