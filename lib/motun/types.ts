export type BoardType = "not" | "todo";

export type Board = {
  id: string;
  title: string;
  type: BoardType;
  description: string;
  pinned: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Entry = {
  id: string;
  board_id: string;
  folder_id: string | null;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Folder = {
  id: string;
  board_id: string;
  parent_id: string | null;
  title: string;
  position: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Priority = "dusuk" | "orta" | "yuksek";
export type Recurrence = "none" | "daily" | "weekly" | "monthly";

export type TodoItem = {
  id: string;
  board_id: string;
  folder_id: string | null;
  parent_id: string | null;
  title: string;
  description: string;
  done: boolean;
  priority: Priority;
  due_date: string | null;
  recurrence: Recurrence;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type TemplateType = "entry" | "todo";

export type Template = {
  id: string;
  type: TemplateType;
  name: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
};

export type PlanPeriodType = "routine" | "week" | "month" | "year";

export type Plan = {
  id: string;
  period_type: PlanPeriodType;
  period_start: string | null;
  title: string;
  note: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type PlanItem = {
  id: string;
  plan_id: string;
  body: string;
  day_offset: number | null;
  target_date: string | null;
  done: boolean;
  position: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type CalendarEventKind = "ozel" | "etkinlik" | "hatirlatma";

export type CalendarEvent = {
  id: string;
  title: string;
  event_date: string;
  kind: CalendarEventKind;
  recurring_yearly: boolean;
  note: string;
  remind_days_before: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export const WEEKDAYS: { offset: number; label: string; short: string }[] = [
  { offset: 0, label: "Pazartesi", short: "Pzt" },
  { offset: 1, label: "Salı", short: "Sal" },
  { offset: 2, label: "Çarşamba", short: "Çar" },
  { offset: 3, label: "Perşembe", short: "Per" },
  { offset: 4, label: "Cuma", short: "Cum" },
  { offset: 5, label: "Cumartesi", short: "Cmt" },
  { offset: 6, label: "Pazar", short: "Paz" },
];

export const EVENT_KINDS: { value: CalendarEventKind; label: string }[] = [
  { value: "ozel", label: "Özel gün" },
  { value: "etkinlik", label: "Etkinlik" },
  { value: "hatirlatma", label: "Hatırlatma" },
];

export const EVENT_KIND_COLOR: Record<CalendarEventKind, string> = {
  ozel: "bg-pink-50 dark:bg-pink-500/10 text-pink-600 dark:text-pink-300",
  etkinlik: "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-300",
  hatirlatma: "bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-300",
};

/** Solid dot color per kind (the calendar's compact phone view). */
export const EVENT_KIND_DOT: Record<CalendarEventKind, string> = {
  ozel: "bg-pink-500 dark:bg-pink-400",
  etkinlik: "bg-blue-500 dark:bg-blue-400",
  hatirlatma: "bg-amber-500 dark:bg-amber-400",
};

export function eventKindLabel(value: CalendarEventKind): string {
  return EVENT_KINDS.find((k) => k.value === value)?.label ?? value;
}

export type EntryVersion = {
  id: string;
  entry_id: string;
  title: string;
  content: string;
  tags: string[];
  created_at: string;
};

export const PRIORITIES: { value: Priority; label: string }[] = [
  { value: "dusuk", label: "Düşük" },
  { value: "orta", label: "Orta" },
  { value: "yuksek", label: "Yüksek" },
];

export const RECURRENCES: { value: Recurrence; label: string }[] = [
  { value: "none", label: "Tekrarlanmıyor" },
  { value: "daily", label: "Her gün" },
  { value: "weekly", label: "Her hafta" },
  { value: "monthly", label: "Her ay" },
];

export function priorityLabel(value: Priority): string {
  return PRIORITIES.find((p) => p.value === value)?.label ?? value;
}

export function recurrenceLabel(value: Recurrence): string {
  return RECURRENCES.find((r) => r.value === value)?.label ?? value;
}
