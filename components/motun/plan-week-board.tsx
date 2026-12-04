"use client";

import { useRef, useState } from "react";
import { WEEKDAYS, type PlanItem, type PlanPeriodType } from "@/lib/motun/types";
import { PLAN_ITEM_DRAG_TYPE } from "@/lib/motun/dnd";
import { addDays, formatDateTR } from "@/lib/motun/date";
import { useServerState, runAction } from "@/lib/motun/optimistic";
import {
  addPlanItem,
  togglePlanItemDone,
  deletePlanItem,
  movePlanItem,
  updatePlanItem,
} from "@/app/motun/plans/actions";

type Bucket = { key: number | null; label: string; short: string; sub?: string; isToday?: boolean };
export type DayOption = { key: number | null; label: string };

function moveLocal(list: PlanItem[], id: string, dayOffset: number | null, beforeId: string | null) {
  const item = list.find((i) => i.id === id);
  if (!item) return list;
  const rest = list.filter((i) => i.id !== id);
  const moved = { ...item, day_offset: dayOffset };
  const at = beforeId ? rest.findIndex((i) => i.id === beforeId) : -1;
  if (at === -1) return [...rest, moved];
  rest.splice(at, 0, moved);
  return rest;
}

/**
 * Plan items with optimistic toggle / delete / move: the list updates immediately and
 * the server action runs in the background (rolled back with a toast if it fails).
 */
export function usePlanItems(serverItems: PlanItem[]) {
  const [items, setItems] = useServerState(serverItems);

  function toggle(id: string) {
    const before = items;
    const target = items.find((i) => i.id === id);
    if (!target) return;
    setItems(items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)));
    runAction(() => togglePlanItemDone(id, !target.done), () => setItems(before));
  }

  function remove(id: string) {
    const before = items;
    setItems(items.filter((i) => i.id !== id));
    runAction(() => deletePlanItem(id), () => setItems(before));
  }

  function move(id: string, dayOffset: number | null, beforeId: string | null) {
    if (id === beforeId) return;
    const before = items;
    setItems(moveLocal(items, id, dayOffset, beforeId));
    runAction(() => movePlanItem(id, dayOffset, beforeId), () => setItems(before));
  }

  return { items, toggle, remove, move };
}

export default function PlanWeekBoard({
  period,
  periodStart,
  items: serverItems,
  todayOffset,
}: {
  period: "week" | "routine";
  periodStart: string | null;
  items: PlanItem[];
  todayOffset: number | null;
}) {
  const [dragId, setDragId] = useState<string | null>(null);
  const { items, toggle, remove, move } = usePlanItems(serverItems);
  // Phones show one day at a time (tabs); md+ shows the full grid.
  const [mobileDay, setMobileDay] = useState<number | null>(todayOffset ?? 0);

  const buckets: Bucket[] = WEEKDAYS.map((w) => ({
    key: w.offset,
    label: w.label,
    short: w.short,
    sub: period === "week" && periodStart ? formatDateTR(addDays(periodStart, w.offset)) : undefined,
    isToday: todayOffset === w.offset,
  }));
  buckets.push({ key: null, label: "Gün belirsiz", short: "?" });
  const dayOptions: DayOption[] = buckets.map((b) => ({ key: b.key, label: b.label }));

  function bucketItems(key: number | null) {
    return items.filter((i) => (key === null ? i.day_offset === null : i.day_offset === key));
  }

  function handleDrop(dayOffset: number | null, beforeId: string | null) {
    const id = dragId;
    setDragId(null);
    if (!id) return;
    move(id, dayOffset, beforeId);
  }

  return (
    <div>
      <div className="md:hidden mb-3 -mx-4 px-4 flex gap-1 overflow-x-auto pb-1" role="tablist">
        {buckets.map((b) => {
          const list = bucketItems(b.key);
          const active = mobileDay === b.key;
          return (
            <button
              key={String(b.key)}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobileDay(b.key)}
              className={`shrink-0 min-w-[3rem] rounded-lg px-2.5 py-2 text-sm transition ${
                active
                  ? "bg-gray-900 dark:bg-white/15 text-white"
                  : b.isToday
                    ? "border border-gray-400 dark:border-white/30 text-gray-800 dark:text-white/80"
                    : "border border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/50"
              }`}
            >
              <span className="block leading-tight">{b.short}</span>
              <span className="block text-[11px] leading-tight opacity-70">
                {list.length ? `${list.filter((i) => i.done).length}/${list.length}` : "·"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {buckets.map((b) => {
          const list = bucketItems(b.key);
          const done = list.filter((i) => i.done).length;
          return (
            <div
              key={String(b.key)}
              onDragOver={(e) => dragId && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleDrop(b.key, null);
              }}
              className={`${mobileDay === b.key ? "flex" : "hidden"} md:flex flex-col gap-2 rounded-xl border p-3 ${
                b.isToday
                  ? "border-gray-400 dark:border-white/30 bg-gray-50/50 dark:bg-white/5"
                  : "border-gray-200 dark:border-white/10"
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-gray-700 dark:text-white/70">{b.label}</span>
                <span className="text-[11px] text-gray-400 dark:text-white/30">
                  {b.sub ? `${b.sub}` : ""}
                  {b.sub && list.length ? " · " : ""}
                  {list.length ? `${done}/${list.length}` : ""}
                </span>
              </div>

              <div className="flex flex-col">
                {list.map((item) => (
                  <PlanRow
                    key={item.id}
                    item={item}
                    showDate={false}
                    dragging={dragId === item.id}
                    onDragStart={(e) => {
                      e.dataTransfer.setData(PLAN_ITEM_DRAG_TYPE, item.id);
                      e.dataTransfer.effectAllowed = "move";
                      setDragId(item.id);
                    }}
                    onDropBefore={() => handleDrop(b.key, item.id)}
                    onToggle={() => toggle(item.id)}
                    onDelete={() => remove(item.id)}
                    dayOptions={dayOptions}
                    onMoveDay={(day) => move(item.id, day, null)}
                  />
                ))}
              </div>

              <AddItemForm
                periodType={period === "routine" ? "routine" : "week"}
                periodStart={periodStart}
                dayOffset={b.key}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AddItemForm({
  periodType,
  periodStart,
  dayOffset,
  placeholder = "+ madde",
  small = true,
}: {
  periodType: PlanPeriodType;
  periodStart: string | null;
  dayOffset: number | null;
  placeholder?: string;
  small?: boolean;
}) {
  const ref = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={ref}
      // onSubmit rather than action: React 19 resets action forms even when the save failed.
      onSubmit={async (e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        if (await runAction(() => addPlanItem(periodType, periodStart, dayOffset, formData))) ref.current?.reset();
      }}
      className={small ? "flex gap-1" : "mt-2 flex gap-2"}
    >
      <input
        name="body"
        placeholder={placeholder}
        className={
          small
            ? "min-w-0 flex-1 rounded-md border border-gray-300 dark:border-white/10 bg-transparent px-2 py-1.5 text-xs outline-none focus:border-gray-500 dark:focus:border-white/30"
            : "min-w-0 flex-1 rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
        }
      />
      <button
        type="submit"
        className={
          small
            ? "rounded-md bg-gray-900 dark:bg-white/10 text-white px-3 py-1.5 text-xs"
            : "rounded-lg bg-gray-900 dark:bg-white/10 text-white px-4 py-2 text-sm font-medium hover:bg-gray-950 dark:hover:bg-white/20 transition"
        }
      >
        Ekle
      </button>
    </form>
  );
}

export function PlanRow({
  item,
  showDate,
  dragging,
  onDragStart,
  onDropBefore,
  onToggle,
  onDelete,
  dayOptions,
  onMoveDay,
}: {
  item: PlanItem;
  showDate: boolean;
  dragging: boolean;
  onDragStart: (e: React.DragEvent) => void;
  onDropBefore: () => void;
  onToggle: () => void;
  onDelete: () => void;
  /** When given, edit mode offers a day picker: the touch-friendly alternative to drag & drop. */
  dayOptions?: DayOption[];
  onMoveDay?: (dayOffset: number | null) => void;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onDropBefore();
      }}
      className={`group flex items-start gap-1.5 rounded-md px-1 py-1 hover:bg-gray-50 dark:hover:bg-white/5 ${
        dragging ? "opacity-40" : ""
      }`}
    >
      <span
        draggable
        onDragStart={onDragStart}
        title="Sürükle"
        className="mt-0.5 shrink-0 cursor-grab active:cursor-grabbing select-none text-gray-300 dark:text-white/20 hover:text-gray-500 dark:hover:text-white/40 [@media(hover:none)]:hidden"
      >
        ⠿
      </span>

      <button
        type="button"
        onClick={onToggle}
        title={item.done ? "Tamamlanmadı işaretle" : "Tamamlandı işaretle"}
        className="-m-2 p-2 shrink-0"
      >
        <span
          className={`h-4 w-4 rounded border flex items-center justify-center text-[10px] ${
            item.done
              ? "bg-gray-900 dark:bg-white/80 border-gray-900 dark:border-white/80 text-white dark:text-gray-900"
              : "border-gray-300 dark:border-white/20"
          }`}
        >
          {item.done ? "✓" : ""}
        </span>
      </button>

      {editing ? (
        <div className="flex flex-1 flex-col gap-1.5 min-w-0">
          <form
            action={updatePlanItem.bind(null, item.id)}
            onSubmit={() => setEditing(false)}
            className="flex flex-wrap gap-1"
          >
            <input
              name="body"
              defaultValue={item.body}
              autoFocus
              className="min-w-0 flex-1 rounded-md border border-gray-300 dark:border-white/10 bg-transparent px-2 py-1 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
            />
            {showDate && (
              <input
                type="date"
                name="target_date"
                defaultValue={item.target_date ?? ""}
                className="rounded-md border border-gray-300 dark:border-white/10 bg-transparent px-2 py-1 text-xs outline-none"
              />
            )}
            <button type="submit" className="rounded-md bg-gray-900 dark:bg-white/10 text-white px-3 py-1 text-xs">
              Kaydet
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-2 py-1 text-xs text-gray-400 dark:text-white/30"
            >
              Vazgeç
            </button>
          </form>
          {dayOptions && onMoveDay && (
            <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-white/50">
              Gün:
              <select
                value={item.day_offset === null ? "" : String(item.day_offset)}
                onChange={(e) => {
                  onMoveDay(e.target.value === "" ? null : Number(e.target.value));
                  setEditing(false);
                }}
                className="rounded-md border border-gray-300 dark:border-white/10 bg-transparent px-2 py-1 text-xs outline-none"
              >
                {dayOptions.map((d) => (
                  <option key={String(d.key)} value={d.key === null ? "" : String(d.key)}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setEditing(true)}
          className={`flex-1 text-left text-sm ${
            item.done ? "line-through text-gray-400 dark:text-white/30" : "text-gray-700 dark:text-white/70"
          }`}
        >
          {item.body}
          {showDate && item.target_date && (
            <span className="ml-2 text-xs text-gray-400 dark:text-white/30">{formatDateTR(item.target_date)}</span>
          )}
        </button>
      )}

      <button
        type="button"
        onClick={onDelete}
        title="Sil"
        aria-label="Sil"
        className="-my-1 shrink-0 px-1.5 py-1 text-gray-300 dark:text-white/20 opacity-0 transition group-hover:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-100 hover:text-red-500"
      >
        ×
      </button>
    </div>
  );
}
