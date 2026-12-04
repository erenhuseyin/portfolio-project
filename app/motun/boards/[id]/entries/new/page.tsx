import { createClient } from "@/lib/supabase/server";
import type { Folder, Template } from "@/lib/motun/types";
import { buildFolderOptions } from "@/lib/motun/folders";
import EntryForm from "@/components/motun/entry-form";
import TemplatePicker from "@/components/motun/template-picker";
import { createEntry } from "@/app/motun/actions";
import { toLinkableEntries } from "@/lib/motun/wiki-link-extension";
import { getBoardFolders } from "@/lib/motun/queries";

export default async function NewEntryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; folder?: string; template?: string }>;
}) {
  const { id } = await params;
  const { error, folder, template } = await searchParams;

  const supabase = await createClient();
  const [{ data: folders }, { data: entries }, { data: templates }, templateResult] = await Promise.all([
    getBoardFolders(id).then((data) => ({ data })), // shared, cached per request
    supabase.from("entries").select("id, title, board_id, boards(title)").is("deleted_at", null),
    supabase.from("templates").select("id, name").eq("type", "entry").order("name"),
    template
      ? supabase.from("templates").select("*").eq("id", template).eq("type", "entry").single()
      : Promise.resolve({ data: null }),
  ]);
  const folderOptions = buildFolderOptions((folders ?? []) as Folder[]);
  const tpl = templateResult.data as Template | null;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Yeni not</h1>
        <TemplatePicker templates={templates ?? []} currentTemplateId={template} />
      </div>
      <EntryForm
        key={template ?? "blank"}
        action={createEntry.bind(null, id)}
        error={error}
        folderId={folder ?? null}
        folderOptions={folderOptions}
        boardId={id}
        linkableEntries={toLinkableEntries(entries ?? [])}
        template={tpl ? { title: tpl.title, content: tpl.content } : null}
      />
    </div>
  );
}
