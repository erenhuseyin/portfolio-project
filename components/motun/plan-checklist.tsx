"use client";

import { useState } from "react";
import type { PlanItem } from "@/lib/motun/types";
import { PlanRow, AddItemForm, usePlanItems } from "@/components/motun/plan-week-board";
import { PLAN_ITEM_DRAG_TYPE } from "@/lib/motun/dnd";

export default function PlanChecklist({
  period,
  periodStart,
  items: serverItems,
}: {
  period: "month" | "year";
  periodStart: string;
  items: PlanItem[];
}) {
  const [dragId, setDragId] = useState<string | null>(null);
  const { items, toggle, remove, move } = usePlanItems(serverItems);
  const done = items.filter((i) => i.done).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;

  function handleDrop(beforeId: string | null) {
    const id = dragId;
    setDragId(null);
    if (!id) return;
    move(id, null, beforeId);
  }

  return (
    <div className="rounded-xl border border-gray-200 dark:border-white/10 p-4">
      {items.length > 0 && (
        <div className="mb-3">
          <div className="mb-1 flex items-center justify-between text-xs text-gray-400 dark:text-white/30">
            <span>İlerleme</span>
            <span>
              {done}/{items.length} · %{pct}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
            <div className="h-full rounded-full bg-gray-900 dark:bg-white/70" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      <div
        onDragOver={(e) => dragId && e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleDrop(null);
        }}
        className="flex flex-col"
      >
        {items.map((item) => (
          <PlanRow
            key={item.id}
            item={item}
            showDate
            dragging={dragId === item.id}
            onDragStart={(e) => {
              e.dataTransfer.setData(PLAN_ITEM_DRAG_TYPE, item.id);
              e.dataTransfer.effectAllowed = "move";
              setDragId(item.id);
            }}
            onDropBefore={() => handleDrop(item.id)}
            onToggle={() => toggle(item.id)}
            onDelete={() => remove(item.id)}
          />
        ))}
        {items.length === 0 && (
          <p className="py-2 text-sm text-gray-400 dark:text-white/30">Henüz hedef yok.</p>
        )}
      </div>

      <AddItemForm
        periodType={period}
        periodStart={periodStart}
        dayOffset={null}
        placeholder="Yeni hedef, Enter'a bas..."
        small={false}
      />
    </div>
  );
}
