"use client";

import { useState } from "react";
import { PRIORITIES, RECURRENCES, type TodoItem } from "@/lib/motun/types";
import RichEditor from "@/components/motun/rich-editor";
import { useDraftContent, formatRelative } from "@/lib/motun/use-draft";

export default function TodoForm({
  todo,
  action,
  error,
  folderId = null,
  folderOptions = [],
  template,
}: {
  todo?: TodoItem;
  action: (formData: FormData) => void;
  error?: string;
  folderId?: string | null;
  folderOptions?: { id: string; label: string }[];
  template?: { title: string; content: string } | null;
}) {
  const { content: description, setContent: setDescription, draftBanner, restoreDraft, dismissDraft } =
    useDraftContent(todo?.description ?? template?.content ?? "");
  const defaultFolderId = todo ? (todo.folder_id ?? "") : (folderId ?? "");
  const defaultTitle = todo?.title ?? template?.title ?? "";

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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="priority">
            Öncelik
          </label>
          <select
            id="priority"
            name="priority"
            defaultValue={todo?.priority ?? "orta"}
            className="w-full rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none"
          >
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="due_date">
            Son tarih (opsiyonel)
          </label>
          <input
            id="due_date"
            name="due_date"
            type="date"
            defaultValue={todo?.due_date ?? ""}
            className="w-full rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="recurrence">
          Tekrar
        </label>
        <select
          id="recurrence"
          name="recurrence"
          defaultValue={todo?.recurrence ?? "none"}
          className="w-full rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none"
        >
          {RECURRENCES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-gray-400 dark:text-white/30">
          Tamamlandı işaretlendiğinde, son tarihi ileriye alınmış bir kopyası otomatik oluşturulur.
        </p>
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-white/60">
        <input type="checkbox" name="done" defaultChecked={todo?.done} className="rounded" />
        Tamamlandı
      </label>

      {!todo && <SubtaskField />}

      <div>
        <label className="block text-sm text-gray-600 dark:text-white/60 mb-1">Açıklama (opsiyonel)</label>
        <input type="hidden" name="description" value={description} />
        <RichEditor content={description} onChange={setDescription} />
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

function SubtaskField() {
  const [subtasks, setSubtasks] = useState<string[]>([]);
  const [draft, setDraft] = useState("");

  function add() {
    const title = draft.trim();
    if (!title) return;
    setSubtasks((prev) => [...prev, title].slice(0, 50));
    setDraft("");
  }

  function remove(index: number) {
    setSubtasks((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <div>
      <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="subtask-draft">
        Alt görevler (opsiyonel)
      </label>

      {subtasks.map((title, i) => (
        <input key={`hidden-${i}`} type="hidden" name="subtasks" value={title} />
      ))}

      {subtasks.length > 0 && (
        <ul className="mb-2 flex flex-col gap-1.5">
          {subtasks.map((title, i) => (
            <li
              key={`${title}-${i}`}
              className="flex items-center justify-between gap-2 rounded-md border border-gray-200 dark:border-white/10 px-2 py-1 text-sm"
            >
              <span className="min-w-0 truncate text-gray-700 dark:text-white/70">{title}</span>
              <button
                type="button"
                onClick={() => remove(i)}
                title="Kaldır"
                className="shrink-0 text-gray-400 dark:text-white/30 hover:text-red-500 transition"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex gap-2">
        <input
          id="subtask-draft"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder="Alt görev başlığı, Enter'a bas..."
          className="flex-1 min-w-0 rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
        />
        <button
          type="button"
          onClick={add}
          className="shrink-0 rounded-lg border border-gray-300 dark:border-white/10 px-4 py-2 text-sm text-gray-600 dark:text-white/60 hover:border-gray-500 dark:hover:border-white/30 hover:text-gray-900 dark:hover:text-white transition"
        >
          Ekle
        </button>
      </div>
    </div>
  );
}
