"use client";

import { useState } from "react";
import Link from "next/link";
import { priorityLabel, type TodoItem } from "@/lib/motun/types";
import { toggleTodoDone, addSubtask } from "@/app/motun/todos/actions";
import { TODO_DRAG_TYPE } from "@/lib/motun/dnd";

const PRIORITY_COLOR: Record<TodoItem["priority"], string> = {
  dusuk: "bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-white/50",
  orta: "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-300",
  yuksek: "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-300",
};

function Checkbox({ done, size = "md" }: { done: boolean; size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-4 w-4 text-[10px]" : "h-5 w-5 text-xs";
  return (
    <span
      className={`shrink-0 ${box} rounded border flex items-center justify-center ${
        done
          ? "bg-gray-900 dark:bg-white/80 border-gray-900 dark:border-white/80 text-white dark:text-gray-900"
          : "border-gray-300 dark:border-white/20"
      }`}
    >
      {done ? "✓" : ""}
    </span>
  );
}

export default function TodoRow({
  todo,
  boardId,
  subtasks = [],
}: {
  todo: TodoItem;
  boardId: string;
  subtasks?: TodoItem[];
}) {
  const [open, setOpen] = useState(false);
  const doneCount = subtasks.filter((s) => s.done).length;
  const hasSubtasks = subtasks.length > 0;

  return (
    <div
      className={`flex items-start gap-2 rounded-xl border border-gray-200 dark:border-white/10 p-4 hover:border-gray-300 dark:hover:border-white/20 transition ${
        todo.done ? "opacity-50" : ""
      }`}
    >
      <span
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(TODO_DRAG_TYPE, todo.id);
          e.dataTransfer.effectAllowed = "move";
        }}
        title="Sürükle"
        className="mt-0.5 shrink-0 cursor-grab active:cursor-grabbing select-none px-1 text-gray-300 dark:text-white/20 hover:text-gray-500 dark:hover:text-white/40"
      >
        ⠿
      </span>

      <form action={toggleTodoDone.bind(null, boardId, todo.id, !todo.done)} className="-m-1 p-1">
        <button type="submit" title={todo.done ? "Tamamlanmadı işaretle" : "Tamamlandı işaretle"}>
          <Checkbox done={todo.done} />
        </button>
      </form>

      <div className="flex-1 min-w-0">
        <Link
          href={`/motun/boards/${boardId}/todos/${todo.id}`}
          className={`font-medium text-gray-900 dark:text-white hover:underline ${
            todo.done ? "line-through" : ""
          }`}
        >
          {todo.title}
        </Link>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <span className={`rounded-full px-2 py-0.5 ${PRIORITY_COLOR[todo.priority]}`}>
            {priorityLabel(todo.priority)}
          </span>
          {todo.due_date && (
            <span className="rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-300 px-2 py-0.5">
              {todo.due_date}
            </span>
          )}
          {todo.recurrence !== "none" && (
            <span className="rounded-full bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-300 px-2 py-0.5">
              🔁
            </span>
          )}
          {hasSubtasks && (
            <span className="rounded-full bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-white/50 px-2 py-0.5">
              {doneCount}/{subtasks.length}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="mt-2 flex items-center gap-1 text-xs text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
        >
          <span className={`transition-transform ${open ? "rotate-90" : ""}`}>▸</span>
          {hasSubtasks ? `Alt görevler (${doneCount}/${subtasks.length})` : "Alt görev ekle"}
        </button>

        {open && (
          <div className="mt-2 flex flex-col gap-0.5 pl-2 border-l border-gray-200 dark:border-white/10">
            {subtasks.map((s) => (
              <form key={s.id} action={toggleTodoDone.bind(null, boardId, s.id, !s.done)}>
                <button
                  type="submit"
                  className="flex w-full items-center gap-2 rounded-md px-1 py-1.5 text-left hover:bg-gray-50 dark:hover:bg-white/5 transition"
                >
                  <Checkbox done={s.done} size="sm" />
                  <span
                    className={`text-sm ${
                      s.done
                        ? "line-through text-gray-400 dark:text-white/30"
                        : "text-gray-600 dark:text-white/70"
                    }`}
                  >
                    {s.title}
                  </span>
                </button>
              </form>
            ))}

            <form action={addSubtask.bind(null, boardId, todo.id)} className="mt-1 flex gap-2">
              <input
                name="title"
                autoFocus={!hasSubtasks}
                placeholder="Alt görev ekle, Enter'a bas..."
                className="flex-1 min-w-0 rounded-md border border-gray-300 dark:border-white/10 bg-transparent px-2 py-1 text-xs outline-none focus:border-gray-500 dark:focus:border-white/30"
              />
              <button
                type="submit"
                className="rounded-md bg-gray-900 dark:bg-white/10 text-white px-2 py-1 text-xs"
              >
                Ekle
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
