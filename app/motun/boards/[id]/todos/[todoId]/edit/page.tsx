import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Folder, TodoItem } from "@/lib/motun/types";
import { buildFolderOptions } from "@/lib/motun/folders";
import { updateTodo, deleteTodo } from "@/app/motun/todos/actions";
import TodoForm from "@/components/motun/todo-form";
import DeleteButton from "@/components/motun/delete-button";
import { getBoardFolders } from "@/lib/motun/queries";

export default async function EditTodoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; todoId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id, todoId } = await params;
  const { error } = await searchParams;

  const supabase = await createClient();
  const [{ data: todo }, { data: folders }] = await Promise.all([
    supabase.from("todo_items").select("*").eq("id", todoId).eq("board_id", id).is("deleted_at", null).single(),
    getBoardFolders(id).then((data) => ({ data })), // shared, cached per request
  ]);

  if (!todo) notFound();
  const typedTodo = todo as TodoItem;
  const folderOptions = buildFolderOptions((folders ?? []) as Folder[]);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <Link
            href={`/motun/boards/${id}/todos/${todoId}`}
            className="text-sm text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
          >
            ← Görüntüle
          </Link>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white mt-1">Görevi düzenle</h1>
        </div>
        <DeleteButton action={deleteTodo.bind(null, id, todoId, typedTodo.folder_id)} />
      </div>
      <TodoForm
        todo={typedTodo}
        action={updateTodo.bind(null, id, todoId)}
        error={error}
        folderOptions={folderOptions}
      />
    </div>
  );
}
