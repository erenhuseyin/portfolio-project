"use client";

import { useState } from "react";
import Link from "next/link";
import { priorityLabel, type TodoItem } from "@/lib/motun/types";
import { setTodoDone, addSubtask } from "@/app/motun/todos/actions";
import { TODO_DRAG_TYPE } from "@/lib/motun/dnd";
import { useServerState, runAction } from "@/lib/motun/optimistic";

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
  // Optimistic: the checkbox flips immediately, the server action runs in the background,
  // and the server's next render (or a rollback on error) settles the final value.
  const [done, setDone] = useServerState(todo.done);
  const [subs, setSubs] = useServerState(subtasks);
  const doneCount = subs.filter((s) => s.done).length;
  const hasSubtasks = subs.length > 0;

  function toggleDone() {
    const next = !done;
    setDone(next);
    runAction(() => setTodoDone(boardId, todo.id, next), () => setDone(!next));
  }

  function toggleSub(id: string, next: boolean) {
    const flip = (value: boolean) => setSubs((list) => list.map((s) => (s.id === id ? { ...s, done: value } : s)));
    flip(next);
    runAction(() => setTodoDone(boardId, id, next), () => flip(!next));
  }

  return (
    <div
      className={`flex items-start gap-2 rounded-xl border border-gray-200 dark:border-white/10 p-4 hover:border-gray-300 dark:hover:border-white/20 transition ${
        done ? "opacity-50" : ""
      }`}
    >
      <span
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(TODO_DRAG_TYPE, todo.id);
          e.dataTransfer.effectAllowed = "move";
        }}
        title="Sürükle"
        className="mt-0.5 shrink-0 cursor-grab active:cursor-grabbing select-none px-1 text-gray-300 dark:text-white/20 hover:text-gray-500 dark:hover:text-white/40 [@media(hover:none)]:hidden"
      >
        ⠿
      </span>

      <button
        type="button"
        onClick={toggleDone}
        title={done ? "Tamamlanmadı işaretle" : "Tamamlandı işaretle"}
        className="-m-2.5 p-2.5 shrink-0"
      >
        <Checkbox done={done} />
      </button>

      <div className="flex-1 min-w-0">
        <Link
          href={`/motun/boards/${boardId}/todos/${todo.id}`}
          className={`font-medium text-gray-900 dark:text-white hover:underline ${
            done ? "line-through" : ""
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
              {doneCount}/{subs.length}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="mt-1 -ml-1 flex items-center gap-1 px-1 py-1.5 text-xs text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
        >
          <span className={`transition-transform ${open ? "rotate-90" : ""}`}>▸</span>
          {hasSubtasks ? `Alt görevler (${doneCount}/${subs.length})` : "Alt görev ekle"}
        </button>

        {open && (
          <div className="mt-2 flex flex-col gap-0.5 pl-2 border-l border-gray-200 dark:border-white/10">
            {subs.map((s) => (
              <div key={s.id}>
                <button
                  type="button"
                  onClick={() => toggleSub(s.id, !s.done)}
                  className="flex w-full items-center gap-2 rounded-md px-1 py-2 text-left hover:bg-gray-50 dark:hover:bg-white/5 transition"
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
              </div>
            ))}

            <form action={addSubtask.bind(null, boardId, todo.id)} className="mt-1 flex gap-2">
              <input
                name="title"
                autoFocus={!hasSubtasks}
                placeholder="Alt görev ekle, Enter'a bas..."
                className="flex-1 min-w-0 rounded-md border border-gray-300 dark:border-white/10 bg-transparent px-2 py-1.5 text-xs outline-none focus:border-gray-500 dark:focus:border-white/30"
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
