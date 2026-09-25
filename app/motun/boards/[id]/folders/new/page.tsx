import { createFolder } from "@/app/motun/folders/actions";

export default async function NewFolderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; parent?: string }>;
}) {
  const { id } = await params;
  const { error, parent } = await searchParams;
  const parentId = parent ?? null;

  return (
    <div>
      <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Yeni klasör</h1>
      {error && <p className="text-sm text-red-600 dark:text-red-400 mb-4">{error}</p>}
      <form action={createFolder.bind(null, id, parentId)} className="flex flex-col gap-4">
        <div>
          <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="title">
            Başlık
          </label>
          <input
            id="title"
            name="title"
            required
            autoFocus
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
