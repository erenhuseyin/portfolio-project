"use client";

import { useRef, useState } from "react";
import { WEEKDAYS, type PlanItem, type PlanPeriodType } from "@/lib/motun/types";
import { PLAN_ITEM_DRAG_TYPE } from "@/lib/motun/dnd";
import { addDays, formatDateTR } from "@/lib/motun/date";
import {
  addPlanItem,
  togglePlanItemDone,
  deletePlanItem,
  movePlanItem,
  updatePlanItem,
} from "@/app/motun/plans/actions";

type Bucket = { key: number | null; label: string; sub?: string; isToday?: boolean };

export default function PlanWeekBoard({
  period,
  periodStart,
  items,
  todayOffset,
}: {
  period: "week" | "routine";
  periodStart: string | null;
  items: PlanItem[];
  todayOffset: number | null;
}) {
  const [dragId, setDragId] = useState<string | null>(null);

  const buckets: Bucket[] = WEEKDAYS.map((w) => ({
    key: w.offset,
    label: w.label,
    sub: period === "week" && periodStart ? formatDateTR(addDays(periodStart, w.offset)) : undefined,
    isToday: todayOffset === w.offset,
  }));
  buckets.push({ key: null, label: "Gün belirsiz" });

  function bucketItems(key: number | null) {
    return items.filter((i) => (key === null ? i.day_offset === null : i.day_offset === key));
  }

  function handleDrop(dayOffset: number | null, beforeId: string | null) {
    const id = dragId;
    setDragId(null);
    if (!id || id === beforeId) return;
    movePlanItem(id, dayOffset, beforeId);
  }

  return (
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
            className={`flex flex-col gap-2 rounded-xl border p-3 ${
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
      action={async (formData) => {
        await addPlanItem(periodType, periodStart, dayOffset, formData);
        ref.current?.reset();
      }}
      className={small ? "flex gap-1" : "mt-2 flex gap-2"}
    >
      <input
        name="body"
        placeholder={placeholder}
        className={
          small
            ? "min-w-0 flex-1 rounded-md border border-gray-300 dark:border-white/10 bg-transparent px-2 py-1 text-xs outline-none focus:border-gray-500 dark:focus:border-white/30"
            : "min-w-0 flex-1 rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
        }
      />
      <button
        type="submit"
        className={
          small
            ? "rounded-md bg-gray-900 dark:bg-white/10 text-white px-2 py-1 text-xs"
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
}: {
  item: PlanItem;
  showDate: boolean;
  dragging: boolean;
  onDragStart: (e: React.DragEvent) => void;
  onDropBefore: () => void;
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
        className="mt-0.5 shrink-0 cursor-grab active:cursor-grabbing select-none text-gray-300 dark:text-white/20 hover:text-gray-500 dark:hover:text-white/40"
      >
        ⠿
      </span>

      <form action={togglePlanItemDone.bind(null, item.id, !item.done)} className="pt-0.5">
        <button
          type="submit"
          className={`h-4 w-4 shrink-0 rounded border flex items-center justify-center text-[10px] ${
            item.done
              ? "bg-gray-900 dark:bg-white/80 border-gray-900 dark:border-white/80 text-white dark:text-gray-900"
              : "border-gray-300 dark:border-white/20"
          }`}
        >
          {item.done ? "✓" : ""}
        </button>
      </form>

      {editing ? (
        <form
          action={updatePlanItem.bind(null, item.id)}
          onSubmit={() => setEditing(false)}
          className="flex flex-1 flex-wrap gap-1"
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
          <button type="submit" className="rounded-md bg-gray-900 dark:bg-white/10 text-white px-2 py-1 text-xs">
            Kaydet
          </button>
        </form>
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

      <form action={deletePlanItem.bind(null, item.id)}>
        <button
          type="submit"
          title="Sil"
          className="shrink-0 text-gray-300 dark:text-white/20 opacity-0 transition group-hover:opacity-100 hover:text-red-500"
        >
          ×
        </button>
      </form>
    </div>
  );
}
