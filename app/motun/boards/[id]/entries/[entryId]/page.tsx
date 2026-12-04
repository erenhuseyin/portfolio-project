import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Entry, EntryVersion } from "@/lib/motun/types";
import { folderPathFromList } from "@/lib/motun/folders";
import RichView from "@/components/motun/rich-view";
import VersionHistory from "@/components/motun/version-history";
import { togglePinned } from "@/app/motun/actions";
import PinButton from "@/components/motun/pin-button";
import { getBoardFolders } from "@/lib/motun/queries";

export default async function EntryViewPage({
  params,
}: {
  params: Promise<{ id: string; entryId: string }>;
}) {
  const { id, entryId } = await params;

  const supabase = await createClient();
  const [{ data: entry }, { data: versions }, { data: allFolders }] = await Promise.all([
    supabase.from("entries").select("*").eq("id", entryId).eq("board_id", id).is("deleted_at", null).single(),
    supabase
      .from("entry_versions")
      .select("*")
      .eq("entry_id", entryId)
      .order("created_at", { ascending: false })
      .limit(20),
    getBoardFolders(id).then((data) => ({ data })), // shared, cached per request
  ]);

  if (!entry) notFound();
  const typedEntry = entry as Entry;
  const versionRows = (versions ?? []) as EntryVersion[];
  const backHref = typedEntry.folder_id
    ? `/motun/boards/${id}/folders/${typedEntry.folder_id}`
    : `/motun/boards/${id}`;
  const folderPath = typedEntry.folder_id
    ? folderPathFromList(
        (allFolders ?? []) as { id: string; title: string; parent_id: string | null }[],
        typedEntry.folder_id
      )
    : [];

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <Link
          href={backHref}
          className="text-sm text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
        >
          ← Geri
        </Link>
        <div className="flex items-center gap-4">
          <Link
            href={`/motun/boards/${id}/entries/${entryId}/edit`}
            className="text-sm text-gray-500 dark:text-white/50 hover:text-gray-800 dark:hover:text-white transition"
          >
            Düzenle
          </Link>
          <PinButton
            pinned={typedEntry.pinned}
            action={async () => {
              "use server";
              return togglePinned(id, entryId, !typedEntry.pinned);
            }}
          />
        </div>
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

      <h1 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">{typedEntry.title}</h1>

      {typedEntry.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {typedEntry.tags.map((tag) => (
            <Link
              key={tag}
              href={`/motun/boards/${id}?tag=${encodeURIComponent(tag)}`}
              className="rounded-full bg-gray-50 dark:bg-white/5 text-gray-400 dark:text-white/40 px-2 py-0.5 text-xs hover:text-gray-700 dark:hover:text-white transition"
            >
              #{tag}
            </Link>
          ))}
        </div>
      )}

      <RichView html={typedEntry.content} />

      {versionRows.length > 0 && (
        <VersionHistory boardId={id} entryId={entryId} versions={versionRows} />
      )}
    </div>
  );
}
