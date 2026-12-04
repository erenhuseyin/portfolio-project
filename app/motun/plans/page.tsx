import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Plan, PlanItem, PlanPeriodType } from "@/lib/motun/types";
import {
  weekStart,
  monthStart,
  yearStart,
  addDays,
  addMonths,
  addYears,
  weekdayOffset,
  localDateString,
  formatRangeTR,
  formatMonthTR,
} from "@/lib/motun/date";
import PlanWeekBoard from "@/components/motun/plan-week-board";
import PlanChecklist from "@/components/motun/plan-checklist";
import PlanNote from "@/components/motun/plan-note";
import RichView from "@/components/motun/rich-view";
import DeleteButton from "@/components/motun/delete-button";
import { fillWeekFromRoutine, copyPreviousWeek, deletePlan } from "./actions";

const PERIODS: { value: Exclude<PlanPeriodType, "routine">; label: string }[] = [
  { value: "week", label: "Hafta" },
  { value: "month", label: "Ay" },
  { value: "year", label: "Yıl" },
];

function resolvePeriod(raw?: string): PlanPeriodType {
  return raw === "month" || raw === "year" || raw === "routine" ? raw : "week";
}

export default async function PlansPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; start?: string }>;
}) {
  const sp = await searchParams;
  const period = resolvePeriod(sp.period);
  const supabase = await createClient();

  const periodStart: string | null =
    period === "routine"
      ? null
      : period === "week"
        ? sp.start ?? weekStart()
        : period === "month"
          ? sp.start ?? monthStart()
          : sp.start ?? yearStart();

  // One parallel round-trip: the plan with its items embedded, plus (week view only) the
  // routine and previous week's item ids for the "fill" buttons. This used to be up to
  // four sequential queries.
  let planQuery = supabase
    .from("plans")
    .select("*, plan_items(*)")
    .eq("period_type", period)
    .is("deleted_at", null)
    .is("plan_items.deleted_at", null)
    .order("position", { referencedTable: "plan_items", ascending: true })
    .order("created_at", { referencedTable: "plan_items", ascending: true });
  planQuery = period === "routine" ? planQuery.is("period_start", null) : planQuery.eq("period_start", periodStart);

  const planItemIds = () =>
    supabase.from("plans").select("id, plan_items(id)").is("deleted_at", null).is("plan_items.deleted_at", null);
  const noPlan = Promise.resolve({ data: null });

  const [{ data: planData }, { data: routinePlan }, { data: prevPlan }] = await Promise.all([
    planQuery.maybeSingle(),
    period === "week"
      ? planItemIds().eq("period_type", "routine").is("period_start", null).maybeSingle()
      : noPlan,
    period === "week"
      ? planItemIds()
          .eq("period_type", "week")
          .eq("period_start", addDays(periodStart as string, -7))
          .maybeSingle()
      : noPlan,
  ]);

  const planRow = planData as (Plan & { plan_items: PlanItem[] | null }) | null;
  const plan: Plan | null = planRow;
  const items: PlanItem[] = planRow?.plan_items ?? [];
  const countItems = (row: unknown) => ((row as { plan_items: unknown[] | null } | null)?.plan_items ?? []).length;
  const routineCount = countItems(routinePlan);
  const prevWeekCount = countItems(prevPlan);

  const doneCount = items.filter((i) => i.done).length;
  const today = localDateString();
  const todayOffset = weekdayOffset(today);
  const isThisWeek = period === "week" && periodStart === weekStart();

  let prevHref = "";
  let nextHref = "";
  let periodLabel = "";
  if (period === "week") {
    prevHref = `/motun/plans?period=week&start=${addDays(periodStart as string, -7)}`;
    nextHref = `/motun/plans?period=week&start=${addDays(periodStart as string, 7)}`;
    periodLabel = formatRangeTR(periodStart as string, addDays(periodStart as string, 6));
  } else if (period === "month") {
    prevHref = `/motun/plans?period=month&start=${addMonths(periodStart as string, -1)}`;
    nextHref = `/motun/plans?period=month&start=${addMonths(periodStart as string, 1)}`;
    periodLabel = formatMonthTR(periodStart as string);
  } else if (period === "year") {
    prevHref = `/motun/plans?period=year&start=${addYears(periodStart as string, -1)}`;
    nextHref = `/motun/plans?period=year&start=${addYears(periodStart as string, 1)}`;
    periodLabel = (periodStart as string).slice(0, 4);
  } else {
    periodLabel = "Haftalık rutin";
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Planlar</h1>
        <div className="flex items-center gap-1 text-sm overflow-x-auto">
          {PERIODS.map((p) => (
            <Link
              key={p.value}
              href={`/motun/plans?period=${p.value}`}
              className={`shrink-0 rounded-full px-3 py-1.5 transition ${
                period === p.value
                  ? "bg-gray-900 dark:bg-white/10 text-white"
                  : "text-gray-500 dark:text-white/50 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              {p.label}
            </Link>
          ))}
          <Link
            href="/motun/plans?period=routine"
            className={`shrink-0 rounded-full px-3 py-1.5 transition ${
              period === "routine"
                ? "bg-gray-900 dark:bg-white/10 text-white"
                : "text-gray-500 dark:text-white/50 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            Rutin
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          {period !== "routine" && (
            <>
              <Link href={prevHref} className="rounded-md border border-gray-300 dark:border-white/10 px-3 py-1.5 text-sm text-gray-500 dark:text-white/50 hover:text-gray-900 dark:hover:text-white transition">
                ‹
              </Link>
              <Link href={nextHref} className="rounded-md border border-gray-300 dark:border-white/10 px-3 py-1.5 text-sm text-gray-500 dark:text-white/50 hover:text-gray-900 dark:hover:text-white transition">
                ›
              </Link>
            </>
          )}
          <span className="text-sm font-medium text-gray-700 dark:text-white/70">{periodLabel}</span>
          {items.length > 0 && (
            <span className="text-xs text-gray-400 dark:text-white/30">
              {doneCount}/{items.length} tamamlandı
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {plan && <DeleteButton action={deletePlan.bind(null, plan.id)} label="Planı sil" />}
          {period === "week" && (
            <Link href="/motun/plans?period=routine" className="text-sm text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition">
              Haftalık rutini düzenle →
            </Link>
          )}
          {period === "routine" && (
            <Link href="/motun/plans?period=week" className="text-sm text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition">
              ← Haftaya dön
            </Link>
          )}
        </div>
      </div>

      {period === "week" && items.length === 0 && (routineCount > 0 || prevWeekCount > 0) && (
        <div className="mb-4 flex flex-wrap gap-2">
          {routineCount > 0 && (
            <form action={fillWeekFromRoutine.bind(null, periodStart as string)}>
              <button className="rounded-lg border border-gray-300 dark:border-white/10 px-3 py-1.5 text-sm text-gray-600 dark:text-white/60 hover:border-gray-500 dark:hover:border-white/30 hover:text-gray-900 dark:hover:text-white transition">
                Rutinden doldur ({routineCount})
              </button>
            </form>
          )}
          {prevWeekCount > 0 && (
            <form action={copyPreviousWeek.bind(null, periodStart as string)}>
              <button className="rounded-lg border border-gray-300 dark:border-white/10 px-3 py-1.5 text-sm text-gray-600 dark:text-white/60 hover:border-gray-500 dark:hover:border-white/30 hover:text-gray-900 dark:hover:text-white transition">
                Geçen haftayı kopyala ({prevWeekCount})
              </button>
            </form>
          )}
        </div>
      )}

      {period === "week" || period === "routine" ? (
        <PlanWeekBoard
          period={period}
          periodStart={periodStart}
          items={items}
          todayOffset={isThisWeek ? todayOffset : null}
        />
      ) : (
        <PlanChecklist period={period} periodStart={periodStart as string} items={items} />
      )}

      <div className="mt-8">
        <h2 className="text-sm font-medium text-gray-500 dark:text-white/50 mb-2">Not</h2>
        <PlanNote
          period={period}
          periodStart={periodStart}
          note={plan?.note ?? ""}
          preview={plan?.note ? <RichView html={plan.note} /> : null}
        />
      </div>
    </div>
  );
}
