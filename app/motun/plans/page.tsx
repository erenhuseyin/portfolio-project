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

  let planQuery = supabase.from("plans").select("*").eq("period_type", period).is("deleted_at", null);
  planQuery = period === "routine" ? planQuery.is("period_start", null) : planQuery.eq("period_start", periodStart);
  const { data: planData } = await planQuery.maybeSingle();
  const plan = (planData as Plan | null) ?? null;

  let items: PlanItem[] = [];
  if (plan) {
    const { data } = await supabase
      .from("plan_items")
      .select("*")
      .eq("plan_id", plan.id)
      .is("deleted_at", null)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true });
    items = (data ?? []) as PlanItem[];
  }

  // Hafta görünümü: rutin ve geçen hafta madde sayıları ("doldur" butonları için).
  let routineCount = 0;
  let prevWeekCount = 0;
  if (period === "week") {
    const [{ data: routinePlan }, { data: prevPlan }] = await Promise.all([
      supabase.from("plans").select("id").eq("period_type", "routine").is("period_start", null).is("deleted_at", null).maybeSingle(),
      supabase.from("plans").select("id").eq("period_type", "week").eq("period_start", addDays(periodStart as string, -7)).is("deleted_at", null).maybeSingle(),
    ]);
    if (routinePlan) {
      const { count } = await supabase.from("plan_items").select("id", { count: "exact", head: true }).eq("plan_id", routinePlan.id).is("deleted_at", null);
      routineCount = count ?? 0;
    }
    if (prevPlan) {
      const { count } = await supabase.from("plan_items").select("id", { count: "exact", head: true }).eq("plan_id", prevPlan.id).is("deleted_at", null);
      prevWeekCount = count ?? 0;
    }
  }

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
        <div className="flex items-center gap-1 text-sm">
          {PERIODS.map((p) => (
            <Link
              key={p.value}
              href={`/motun/plans?period=${p.value}`}
              className={`rounded-full px-3 py-1 transition ${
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
            className={`rounded-full px-3 py-1 transition ${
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
              <Link href={prevHref} className="rounded-md border border-gray-300 dark:border-white/10 px-2 py-1 text-sm text-gray-500 dark:text-white/50 hover:text-gray-900 dark:hover:text-white transition">
                ‹
              </Link>
              <Link href={nextHref} className="rounded-md border border-gray-300 dark:border-white/10 px-2 py-1 text-sm text-gray-500 dark:text-white/50 hover:text-gray-900 dark:hover:text-white transition">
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
        <PlanNote period={period} periodStart={periodStart} note={plan?.note ?? ""} />
      </div>
    </div>
  );
}
