import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Folder } from "@/lib/motun/types";
import { folderPathFromList } from "@/lib/motun/folders";
import BoardContents from "@/components/motun/board-contents";

type SearchParams = { q?: string; tag?: string };

export default async function FolderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; folderId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { id, folderId } = await params;
  const { q, tag } = await searchParams;

  const supabase = await createClient();
  const [{ data: folder }, { data: board }, { data: allFolders }] = await Promise.all([
    supabase.from("folders").select("*").eq("id", folderId).eq("board_id", id).is("deleted_at", null).single(),
    supabase.from("boards").select("id").eq("id", id).is("deleted_at", null).single(),
    supabase.from("folders").select("id, title, parent_id").eq("board_id", id).is("deleted_at", null),
  ]);

  if (!folder || !board) notFound();
  const typedFolder = folder as Folder;
  const folderPath = folderPathFromList(
    (allFolders ?? []) as { id: string; title: string; parent_id: string | null }[],
    folderId
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1 text-xs text-gray-400 dark:text-white/30 mb-2">
        <Link href={`/motun/boards/${id}`} className="hover:text-gray-700 dark:hover:text-white transition">
          Kök
        </Link>
        {folderPath.map((f) => (
          <span key={f.id} className="flex items-center gap-1">
            <span>/</span>
            {f.id === folderId ? (
              <span className="text-gray-600 dark:text-white/50">{f.title}</span>
            ) : (
              <Link
                href={`/motun/boards/${id}/folders/${f.id}`}
                className="hover:text-gray-700 dark:hover:text-white transition"
              >
                {f.title}
              </Link>
            )}
          </span>
        ))}
      </div>

      <div className="flex items-start justify-between gap-4 mb-4">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-white">{typedFolder.title}</h1>
        <div className="flex items-center gap-3 shrink-0 flex-wrap justify-end">
          <Link
            href={`/motun/boards/${id}/folders/${folderId}/edit`}
            className="text-sm text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
          >
            Düzenle
          </Link>
          <Link
            href={`/motun/boards/${id}/folders/new?parent=${folderId}`}
            className="text-sm rounded-full border border-gray-300 dark:border-white/10 px-4 py-1.5 text-gray-500 dark:text-white/50 hover:text-gray-800 dark:hover:text-white transition"
          >
            + Klasör
          </Link>
          <Link
            href={`/motun/boards/${id}/entries/new?folder=${folderId}`}
            className="text-sm rounded-full border border-gray-300 dark:border-white/10 px-4 py-1.5 text-gray-500 dark:text-white/50 hover:text-gray-800 dark:hover:text-white transition"
          >
            + Yeni not
          </Link>
          <Link
            href={`/motun/boards/${id}/todos/new?folder=${folderId}`}
            className="text-sm rounded-full bg-gray-900 dark:bg-white/10 text-white px-4 py-1.5 hover:bg-gray-950 dark:hover:bg-white/20 transition"
          >
            + Detaylı görev
          </Link>
        </div>
      </div>

      <BoardContents
        boardId={id}
        folderId={folderId}
        actionHref={`/motun/boards/${id}/folders/${folderId}`}
        q={q}
        tag={tag}
      />
    </div>
  );
}
