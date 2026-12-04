"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getErrorMessage, validateString } from "@/lib/utils";
import { sanitizeContent } from "@/lib/motun/sanitize";
import { addDays } from "@/lib/motun/date";
import type { PlanPeriodType } from "@/lib/motun/types";
import type { ActionResult } from "@/lib/motun/action-result";

function revalidate() {
  revalidatePath("/motun/plans");
  revalidatePath("/motun");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function ensurePlan(supabase: any, periodType: PlanPeriodType, periodStart: string | null): Promise<string> {
  const isRoutine = periodType === "routine";

  const select = () => {
    let q = supabase.from("plans").select("id").eq("period_type", periodType).is("deleted_at", null);
    q = isRoutine ? q.is("period_start", null) : q.eq("period_start", periodStart);
    return q.maybeSingle();
  };

  const { data: existing } = await select();
  if (existing) return existing.id as string;

  const { data: created, error } = await supabase
    .from("plans")
    .insert({ period_type: periodType, period_start: isRoutine ? null : periodStart })
    .select("id")
    .single();
  if (created) return created.id as string;

  // Benzersiz index yarışı: yeniden seç.
  const { data: again } = await select();
  if (again) return again.id as string;

  throw new Error(error?.message ?? "Plan oluşturulamadı");
}

async function nextPosition(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  planId: string,
  dayOffset: number | null,
): Promise<number> {
  let q = supabase.from("plan_items").select("position").eq("plan_id", planId).is("deleted_at", null);
  q = dayOffset === null ? q.is("day_offset", null) : q.eq("day_offset", dayOffset);
  const { data } = await q.order("position", { ascending: false }).limit(1);
  return ((data?.[0]?.position as number | undefined) ?? -1) + 1;
}

export async function addPlanItem(
  periodType: PlanPeriodType,
  periodStart: string | null,
  dayOffset: number | null,
  formData: FormData,
): Promise<ActionResult> {
  const body = String(formData.get("body") ?? "").trim();
  if (!validateString(body, 500)) return { error: "Madde boş olamaz (en fazla 500 karakter)." };

  const supabase = await createClient();
  try {
    const planId = await ensurePlan(supabase, periodType, periodStart || null);
    const position = await nextPosition(supabase, planId, dayOffset);
    const { error } = await supabase
      .from("plan_items")
      .insert({ plan_id: planId, body, day_offset: dayOffset, position });
    if (error) return { error: getErrorMessage(error) };
  } catch (e) {
    return { error: getErrorMessage(e) };
  }
  revalidate();
  return {};
}

export async function togglePlanItemDone(itemId: string, done: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("plan_items").update({ done }).eq("id", itemId);
  if (error) return { error: getErrorMessage(error) };
  revalidate();
  return {};
}

export async function updatePlanItem(itemId: string, formData: FormData) {
  const body = String(formData.get("body") ?? "").trim();
  if (!validateString(body, 500)) return;

  const patch: Record<string, unknown> = { body };
  if (formData.has("target_date")) {
    const raw = String(formData.get("target_date") ?? "");
    patch.target_date = raw === "" ? null : raw;
  }

  const supabase = await createClient();
  await supabase.from("plan_items").update(patch).eq("id", itemId);
  revalidate();
}

export async function deletePlanItem(itemId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("plan_items")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", itemId);
  if (error) return { error: getErrorMessage(error) };
  revalidate();
  return {};
}

export async function movePlanItem(
  itemId: string,
  dayOffset: number | null,
  beforeId: string | null,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: item } = await supabase.from("plan_items").select("plan_id").eq("id", itemId).single();
  if (!item) return { error: "Madde bulunamadı." };

  let q = supabase
    .from("plan_items")
    .select("id")
    .eq("plan_id", item.plan_id)
    .is("deleted_at", null)
    .neq("id", itemId);
  q = dayOffset === null ? q.is("day_offset", null) : q.eq("day_offset", dayOffset);
  const { data: bucket } = await q.order("position", { ascending: true }).order("created_at", { ascending: true });

  const ids = ((bucket ?? []) as { id: string }[]).map((r) => r.id);
  const at = beforeId && ids.includes(beforeId) ? ids.indexOf(beforeId) : ids.length;
  ids.splice(at, 0, itemId);

  const results = await Promise.all(
    ids.map((id, i) => supabase.from("plan_items").update({ position: i, day_offset: dayOffset }).eq("id", id)),
  );
  const failed = results.find((r) => r.error);
  revalidate();
  return failed?.error ? { error: getErrorMessage(failed.error) } : {};
}

export async function deletePlan(planId: string) {
  const supabase = await createClient();
  const now = new Date().toISOString();
  await supabase.from("plan_items").update({ deleted_at: now }).eq("plan_id", planId).is("deleted_at", null);
  await supabase.from("plans").update({ deleted_at: now }).eq("id", planId);
  revalidate();
}

export async function updatePlanNote(
  periodType: PlanPeriodType,
  periodStart: string | null,
  formData: FormData,
) {
  const note = sanitizeContent(String(formData.get("note") ?? ""));
  const supabase = await createClient();
  const planId = await ensurePlan(supabase, periodType, periodStart || null);
  await supabase.from("plans").update({ note }).eq("id", planId);
  revalidate();
}

export async function fillWeekFromRoutine(weekStartStr: string) {
  const supabase = await createClient();
  const { data: routine } = await supabase
    .from("plans")
    .select("id")
    .eq("period_type", "routine")
    .is("period_start", null)
    .is("deleted_at", null)
    .maybeSingle();
  if (!routine) return;

  const { data: rItems } = await supabase
    .from("plan_items")
    .select("body, day_offset, position")
    .eq("plan_id", routine.id)
    .is("deleted_at", null)
    .order("position", { ascending: true });
  if (!rItems || rItems.length === 0) return;

  const weekPlanId = await ensurePlan(supabase, "week", weekStartStr);
  await supabase.from("plan_items").insert(
    (rItems as { body: string; day_offset: number | null; position: number }[]).map((r) => ({
      plan_id: weekPlanId,
      body: r.body,
      day_offset: r.day_offset,
      position: r.position,
      done: false,
    })),
  );
  revalidate();
}

export async function copyPreviousWeek(weekStartStr: string) {
  const supabase = await createClient();
  const prevStart = addDays(weekStartStr, -7);
  const { data: prevPlan } = await supabase
    .from("plans")
    .select("id")
    .eq("period_type", "week")
    .eq("period_start", prevStart)
    .is("deleted_at", null)
    .maybeSingle();
  if (!prevPlan) return;

  const { data: items } = await supabase
    .from("plan_items")
    .select("body, day_offset, target_date, position")
    .eq("plan_id", prevPlan.id)
    .is("deleted_at", null)
    .order("position", { ascending: true });
  if (!items || items.length === 0) return;

  const weekPlanId = await ensurePlan(supabase, "week", weekStartStr);
  await supabase.from("plan_items").insert(
    (items as { body: string; day_offset: number | null; target_date: string | null; position: number }[]).map(
      (r) => ({
        plan_id: weekPlanId,
        body: r.body,
        day_offset: r.day_offset,
        target_date: r.target_date,
        position: r.position,
        done: false,
      }),
    ),
  );
  revalidate();
}
