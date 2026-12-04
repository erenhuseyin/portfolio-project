"use client";

import { useState } from "react";
import EntryCard, { type EntrySummary } from "@/components/motun/entry-card";
import { bulkMoveEntries, bulkDeleteEntries, bulkTagEntries } from "@/app/motun/actions";

export default function EntryList({
  boardId,
  entries,
  folderOptions,
}: {
  boardId: string;
  entries: EntrySummary[];
  folderOptions: { id: string; label: string }[];
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [moveTarget, setMoveTarget] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function clearSelection() {
    setSelected(new Set());
    setConfirmingDelete(false);
    setMoveTarget("");
    setTagInput("");
    setError(null);
  }

  async function handleMove() {
    if (!moveTarget) return;
    setBusy(true);
    const result = await bulkMoveEntries(boardId, Array.from(selected), moveTarget === "__root__" ? null : moveTarget);
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    clearSelection();
  }

  async function handleDelete() {
    setBusy(true);
    const result = await bulkDeleteEntries(boardId, Array.from(selected));
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    clearSelection();
  }

  async function handleTag() {
    if (!tagInput.trim()) return;
    setBusy(true);
    const result = await bulkTagEntries(boardId, Array.from(selected), tagInput);
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    clearSelection();
  }

  return (
    <div className="flex flex-col gap-3">
      {selected.size > 0 && (
        <div className="fixed inset-x-2 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 shadow-lg md:static md:shadow-none flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-gray-800 md:dark:bg-white/5 px-3 py-2 text-sm">
          <span className="text-gray-600 dark:text-white/60">{selected.size} seçili</span>

          <select
            value={moveTarget}
            onChange={(e) => setMoveTarget(e.target.value)}
            className="rounded-md border border-gray-300 dark:border-white/10 bg-transparent px-2 py-1 text-xs outline-none"
          >
            <option value="">Klasöre taşı...</option>
            <option value="__root__">Kök</option>
            {folderOptions.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!moveTarget || busy}
            onClick={handleMove}
            className="rounded-md border border-gray-300 dark:border-white/10 px-2 py-1 text-xs disabled:opacity-40"
          >
            Taşı
          </button>

          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            placeholder="Etiket ekle..."
            className="w-28 rounded-md border border-gray-300 dark:border-white/10 bg-transparent px-2 py-1 text-xs outline-none"
          />
          <button
            type="button"
            disabled={!tagInput.trim() || busy}
            onClick={handleTag}
            className="rounded-md border border-gray-300 dark:border-white/10 px-2 py-1 text-xs disabled:opacity-40"
          >
            Etiketle
          </button>

          {confirmingDelete ? (
            <span className="flex items-center gap-1.5">
              <span className="text-xs text-red-500">Emin misin?</span>
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="rounded-md bg-red-600 text-white px-2 py-1 text-xs"
              >
                Evet, sil
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="text-xs text-gray-400 dark:text-white/30"
              >
                Vazgeç
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="rounded-md border border-red-200 dark:border-red-500/20 text-red-500 px-2 py-1 text-xs"
            >
              Sil
            </button>
          )}

          <button
            type="button"
            onClick={clearSelection}
            className="ml-auto text-xs text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
          >
            Seçimi temizle
          </button>
        </div>
      )}

      {error && (
        <p className="text-xs text-red-500 -mt-1">{error}</p>
      )}

      {entries.map((entry) => (
        <div key={entry.id} className="flex items-start gap-2">
          <input
            type="checkbox"
            checked={selected.has(entry.id)}
            onChange={() => toggle(entry.id)}
            aria-label={`${entry.title} seç`}
            className="mt-4 h-5 w-5 md:h-4 md:w-4 rounded shrink-0"
          />
          <div className="flex-1 min-w-0">
            <EntryCard entry={entry} boardId={boardId} />
          </div>
        </div>
      ))}
    </div>
  );
}
