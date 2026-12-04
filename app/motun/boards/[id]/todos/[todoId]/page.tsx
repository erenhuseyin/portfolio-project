import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { priorityLabel, recurrenceLabel, type TodoItem } from "@/lib/motun/types";
import { folderPathFromList } from "@/lib/motun/folders";
import RichView from "@/components/motun/rich-view";
import { toggleTodoDone, addSubtask } from "@/app/motun/todos/actions";
import { getBoardFolders } from "@/lib/motun/queries";

const PRIORITY_COLOR: Record<TodoItem["priority"], string> = {
  dusuk: "bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-white/50",
  orta: "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-300",
  yuksek: "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-300",
};

export default async function TodoViewPage({
  params,
}: {
  params: Promise<{ id: string; todoId: string }>;
}) {
  const { id, todoId } = await params;

  const supabase = await createClient();
  const [{ data: todo }, { data: subtasks }, { data: allFolders }] = await Promise.all([
    supabase.from("todo_items").select("*").eq("id", todoId).eq("board_id", id).is("deleted_at", null).single(),
    supabase
      .from("todo_items")
      .select("*")
      .eq("parent_id", todoId)
      .is("deleted_at", null)
      .order("created_at", { ascending: true }),
    getBoardFolders(id).then((data) => ({ data })), // shared, cached per request
  ]);

  if (!todo) notFound();
  const typedTodo = todo as TodoItem;

  const folderPath = typedTodo.folder_id
    ? folderPathFromList(
        (allFolders ?? []) as { id: string; title: string; parent_id: string | null }[],
        typedTodo.folder_id
      )
    : [];

  const backHref = typedTodo.folder_id
    ? `/motun/boards/${id}/folders/${typedTodo.folder_id}`
    : `/motun/boards/${id}`;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <Link
          href={backHref}
          className="text-sm text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
        >
          ← Geri
        </Link>
        <Link
          href={`/motun/boards/${id}/todos/${todoId}/edit`}
          className="text-sm text-gray-500 dark:text-white/50 hover:text-gray-800 dark:hover:text-white transition"
        >
          Düzenle
        </Link>
      </div>

      {folderPath.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 text-xs text-gray-400 dark:text-white/30 mb-2">
          <Link href={`/motun/boards/${id}`} className="hover:text-gray-700 dark:hover:text-white transition">
            Kök
          </Link>
          {folderPath.map((f) => (
            <span key={f.id} className="flex items-center gap-1">
              <span>/</span>
              <Link
                href={`/motun/boards/${id}/folders/${f.id}`}
                className="hover:text-gray-700 dark:hover:text-white transition"
              >
                {f.title}
              </Link>
            </span>
          ))}
        </div>
      )}

      <h1
        className={`text-2xl font-semibold text-gray-900 dark:text-white mb-2 ${
          typedTodo.done ? "line-through opacity-60" : ""
        }`}
      >
        {typedTodo.title}
      </h1>

      <div className="flex flex-wrap items-center gap-2 text-xs mb-6">
        <span className={`rounded-full px-2 py-0.5 ${PRIORITY_COLOR[typedTodo.priority]}`}>
          {priorityLabel(typedTodo.priority)}
        </span>
        {typedTodo.due_date && (
          <span className="rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-300 px-2 py-0.5">
            {typedTodo.due_date}
          </span>
        )}
        {typedTodo.recurrence !== "none" && (
          <span className="rounded-full bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-300 px-2 py-0.5">
            🔁 {recurrenceLabel(typedTodo.recurrence)}
          </span>
        )}
        <form action={toggleTodoDone.bind(null, id, todoId, !typedTodo.done)}>
          <button
            type="submit"
            className="rounded-full border border-gray-300 dark:border-white/10 px-2 py-0.5 text-gray-600 dark:text-white/60 hover:border-gray-500 dark:hover:border-white/30 transition"
          >
            {typedTodo.done ? "Tamamlanmadı işaretle" : "Tamamlandı işaretle"}
          </button>
        </form>
      </div>

      <RichView html={typedTodo.description} />

      {(() => {
        const subs = (subtasks ?? []) as TodoItem[];
        const doneCount = subs.filter((s) => s.done).length;
        return (
          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-white/10">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-500 dark:text-white/50">
              Alt görevler
              {subs.length > 0 && (
                <span className="rounded-full bg-gray-100 dark:bg-white/10 px-2 py-0.5 text-xs">
                  {doneCount}/{subs.length}
                </span>
              )}
            </h2>

            <div className="flex flex-col gap-0.5">
              {subs.map((s) => (
                <form key={s.id} action={toggleTodoDone.bind(null, id, s.id, !s.done)}>
                  <button
                    type="submit"
                    className="flex w-full items-center gap-3 rounded-md px-1 py-2 text-left hover:bg-gray-50 dark:hover:bg-white/5 transition"
                  >
                    <span
                      className={`h-5 w-5 shrink-0 rounded border flex items-center justify-center text-xs ${
                        s.done
                          ? "bg-gray-900 dark:bg-white/80 border-gray-900 dark:border-white/80 text-white dark:text-gray-900"
                          : "border-gray-300 dark:border-white/20"
                      }`}
                    >
                      {s.done ? "✓" : ""}
                    </span>
                    <span
                      className={`text-sm ${
                        s.done
                          ? "line-through text-gray-400 dark:text-white/30"
                          : "text-gray-700 dark:text-white/70"
                      }`}
                    >
                      {s.title}
                    </span>
                  </button>
                </form>
              ))}
            </div>

            <form action={addSubtask.bind(null, id, todoId)} className="mt-2 flex gap-2">
              <input
                name="title"
                placeholder="Alt görev ekle, Enter'a bas..."
                className="flex-1 min-w-0 rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
              />
              <button
                type="submit"
                className="rounded-lg bg-gray-900 dark:bg-white/10 text-white px-4 py-2 text-sm font-medium hover:bg-gray-950 dark:hover:bg-white/20 transition"
              >
                Ekle
              </button>
            </form>
          </div>
        );
      })()}
    </div>
  );
}
