import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Folder } from "@/lib/motun/types";
import { updateFolder, deleteFolder } from "@/app/motun/folders/actions";
import DeleteButton from "@/components/motun/delete-button";

export default async function EditFolderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; folderId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id, folderId } = await params;
  const { error } = await searchParams;

  const supabase = await createClient();
  const { data: folder } = await supabase
    .from("folders")
    .select("*")
    .eq("id", folderId)
    .eq("board_id", id)
    .is("deleted_at", null)
    .single();

  if (!folder) notFound();
  const typedFolder = folder as Folder;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <Link
            href={`/motun/boards/${id}/folders/${folderId}`}
            className="text-sm text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
          >
            ← Görüntüle
          </Link>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white mt-1">Klasörü düzenle</h1>
        </div>
        <DeleteButton
          action={deleteFolder.bind(null, id, folderId, typedFolder.parent_id)}
          label="Klasörü sil"
        />
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400 mb-4">{error}</p>}
      <p className="text-sm text-amber-600 dark:text-amber-400 mb-4">
        Bu klasörü silersen içindeki tüm alt klasörler, notlar ve görevler çöp kutusuna taşınır (30 gün içinde geri alabilirsin).
      </p>

      <form action={updateFolder.bind(null, id, folderId)} className="flex flex-col gap-4">
        <div>
          <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="title">
            Başlık
          </label>
          <input
            id="title"
            name="title"
            defaultValue={typedFolder.title}
            required
            className="w-full rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
          />
        </div>
        <button
          type="submit"
          className="self-start rounded-lg bg-gray-900 dark:bg-white/10 text-white px-6 py-2 text-sm font-medium hover:bg-gray-950 dark:hover:bg-white/20 transition"
        >
          Kaydet
        </button>
      </form>
    </div>
  );
}
