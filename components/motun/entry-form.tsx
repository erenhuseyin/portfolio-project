"use client";

import type { Entry } from "@/lib/motun/types";
import RichEditor from "@/components/motun/rich-editor";
import type { LinkableEntry } from "@/lib/motun/wiki-link-extension";
import { useDraftContent, formatRelative } from "@/lib/motun/use-draft";

export default function EntryForm({
  entry,
  action,
  error,
  folderId = null,
  folderOptions = [],
  boardId,
  linkableEntries = [],
  template,
}: {
  entry?: Entry;
  action: (formData: FormData) => void;
  error?: string;
  folderId?: string | null;
  folderOptions?: { id: string; label: string }[];
  boardId?: string;
  linkableEntries?: LinkableEntry[];
  template?: { title: string; content: string } | null;
}) {
  const { content, setContent, draftBanner, restoreDraft, dismissDraft } = useDraftContent(
    entry?.content ?? template?.content ?? ""
  );
  const defaultFolderId = entry ? (entry.folder_id ?? "") : (folderId ?? "");
  const defaultTitle = entry?.title ?? template?.title ?? "";

  return (
    <form action={action} className="flex flex-col gap-4">
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      {draftBanner && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200">
          <span>Kaydedilmemiş bir taslağınız var ({formatRelative(draftBanner.savedAt)}).</span>
          <div className="flex gap-3 shrink-0">
            <button type="button" onClick={restoreDraft} className="underline hover:no-underline">
              Taslağı Yükle
            </button>
            <button type="button" onClick={dismissDraft} className="text-amber-600 dark:text-amber-300/70 hover:text-amber-800 dark:hover:text-amber-100">
              Yoksay
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="title">
            Başlık
          </label>
          <input
            id="title"
            name="title"
            defaultValue={defaultTitle}
            required
            className="w-full rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
          />
        </div>

        <div>
          <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="folder_id">
            Klasör
          </label>
          <select
            id="folder_id"
            name="folder_id"
            defaultValue={defaultFolderId}
            className="w-full rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none"
          >
            <option value="">Kök (klasörsüz)</option>
            {folderOptions.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="tags">
            Etiketler (virgülle ayır)
          </label>
          <input
            id="tags"
            name="tags"
            defaultValue={entry?.tags.join(", ")}
            placeholder="ör: python, tez"
            className="w-full rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-white/60">
        <input type="checkbox" name="pinned" defaultChecked={entry?.pinned} className="rounded" />
        Sabitle (listede üstte göster)
      </label>

      <div>
        <label className="block text-sm text-gray-600 dark:text-white/60 mb-1">İçerik</label>
        <input type="hidden" name="content" value={content} />
        <RichEditor
          content={content}
          onChange={setContent}
          boardId={boardId}
          linkableEntries={linkableEntries}
        />
      </div>

      <button
        type="submit"
        className="self-start rounded-lg bg-gray-900 dark:bg-white/10 text-white px-6 py-2 text-sm font-medium hover:bg-gray-950 dark:hover:bg-white/20 transition xl:hidden"
      >
        Kaydet
      </button>
    </form>
  );
}
