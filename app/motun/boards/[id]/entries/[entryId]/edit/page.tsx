import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Entry, Folder } from "@/lib/motun/types";
import { buildFolderOptions } from "@/lib/motun/folders";
import { updateEntry, deleteEntry } from "@/app/motun/actions";
import EntryForm from "@/components/motun/entry-form";
import DeleteButton from "@/components/motun/delete-button";
import { toLinkableEntries } from "@/lib/motun/wiki-link-extension";
import { getBoardFolders } from "@/lib/motun/queries";

export default async function EditEntryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; entryId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id, entryId } = await params;
  const { error } = await searchParams;

  const supabase = await createClient();
  const { data: entry } = await supabase
    .from("entries")
    .select("*")
    .eq("id", entryId)
    .eq("board_id", id)
    .is("deleted_at", null)
    .single();

  if (!entry) notFound();
  const typedEntry = entry as Entry;

  const [{ data: folders }, { data: entries }] = await Promise.all([
    getBoardFolders(id).then((data) => ({ data })), // shared, cached per request
    supabase
      .from("entries")
      .select("id, title, board_id, boards(title)")
      .is("deleted_at", null)
      .neq("id", entryId),
  ]);
  const folderOptions = buildFolderOptions((folders ?? []) as Folder[]);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <Link
            href={`/motun/boards/${id}/entries/${entryId}`}
            className="text-sm text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
          >
            ← Görüntüle
          </Link>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white mt-1">Notu düzenle</h1>
        </div>
        <DeleteButton action={deleteEntry.bind(null, id, entryId, typedEntry.folder_id)} />
      </div>
      <EntryForm
        entry={typedEntry}
        action={updateEntry.bind(null, id, entryId)}
        error={error}
        folderOptions={folderOptions}
        boardId={id}
        linkableEntries={toLinkableEntries(entries ?? [])}
      />
    </div>
  );
}
