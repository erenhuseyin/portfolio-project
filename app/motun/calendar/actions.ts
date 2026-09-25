"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { validateString } from "@/lib/utils";
import type { CalendarEventKind } from "@/lib/motun/types";

function revalidate() {
  revalidatePath("/motun/calendar");
  revalidatePath("/motun");
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type EventInput = {
  title: string;
  event_date: string;
  kind: CalendarEventKind;
  recurring_yearly: boolean;
  note: string;
  remind_days_before: number;
};

function parse(formData: FormData): EventInput | null {
  const title = String(formData.get("title") ?? "").trim();
  const event_date = String(formData.get("event_date") ?? "").trim();
  if (!validateString(title, 200) || !DATE_RE.test(event_date)) return null;

  const kindRaw = String(formData.get("kind") ?? "ozel");
  const kind: CalendarEventKind =
    kindRaw === "etkinlik" || kindRaw === "hatirlatma" ? kindRaw : "ozel";

  const remindRaw = Number(formData.get("remind_days_before") ?? 3);
  const remind_days_before = Number.isFinite(remindRaw)
    ? Math.min(365, Math.max(0, Math.round(remindRaw)))
    : 3;

  const note = String(formData.get("note") ?? "").trim().slice(0, 2000);
  const recurring_yearly = formData.get("recurring_yearly") === "on";

  return { title, event_date, kind, recurring_yearly, note, remind_days_before };
}

export async function addEvent(formData: FormData) {
  const input = parse(formData);
  if (!input) return;
  const supabase = await createClient();
  await supabase.from("calendar_events").insert(input);
  revalidate();
}

export async function updateEvent(id: string, formData: FormData) {
  const input = parse(formData);
  if (!input) return;
  const supabase = await createClient();
  await supabase.from("calendar_events").update(input).eq("id", id);
  revalidate();
}

export async function deleteEvent(id: string) {
  const supabase = await createClient();
  await supabase.from("calendar_events").update({ deleted_at: new Date().toISOString() }).eq("id", id);
  revalidate();
}
