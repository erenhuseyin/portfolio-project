import { createClient } from "@/lib/supabase/server";
import type { Folder, Template } from "@/lib/motun/types";
import { buildFolderOptions } from "@/lib/motun/folders";
import TodoForm from "@/components/motun/todo-form";
import TemplatePicker from "@/components/motun/template-picker";
import { createTodo } from "@/app/motun/todos/actions";
import { getBoardFolders } from "@/lib/motun/queries";

export default async function NewTodoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; folder?: string; template?: string }>;
}) {
  const { id } = await params;
  const { error, folder, template } = await searchParams;

  const supabase = await createClient();
  const [{ data: folders }, { data: templates }, templateResult] = await Promise.all([
    getBoardFolders(id).then((data) => ({ data })), // shared, cached per request
    supabase.from("templates").select("id, name").eq("type", "todo").order("name"),
    template
      ? supabase.from("templates").select("*").eq("id", template).eq("type", "todo").single()
      : Promise.resolve({ data: null }),
  ]);
  const folderOptions = buildFolderOptions((folders ?? []) as Folder[]);
  const tpl = templateResult.data as Template | null;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Yeni görev</h1>
        <TemplatePicker templates={templates ?? []} currentTemplateId={template} />
      </div>
      <TodoForm
        key={template ?? "blank"}
        action={createTodo.bind(null, id)}
        error={error}
        folderId={folder ?? null}
        folderOptions={folderOptions}
        template={tpl ? { title: tpl.title, content: tpl.content } : null}
      />
    </div>
  );
}
