import Link from "next/link";
import { notFound } from "next/navigation";
import { getBoardFolders } from "@/lib/motun/queries";
import { buildFolderOptions, folderSubtreeIds } from "@/lib/motun/folders";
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

  const folders = await getBoardFolders(id);
  const typedFolder = folders.find((f) => f.id === folderId);
  if (!typedFolder) notFound();

  // A folder can't move into itself or any of its own sub-folders.
  const blocked = folderSubtreeIds(folders, folderId);
  const parentOptions = buildFolderOptions(folders).filter((o) => !blocked.has(o.id));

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
        <div>
          <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="parent_id">
            Üst klasör
          </label>
          <select
            id="parent_id"
            name="parent_id"
            defaultValue={typedFolder.parent_id ?? ""}
            className="w-full rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none"
          >
            <option value="">Kök</option>
            {parentOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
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
