"use client";

import { useState } from "react";

export default function DeleteButton({
  action,
  label = "Sil",
}: {
  action: () => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm text-red-500 hover:text-red-600 transition"
      >
        {label}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm text-gray-700 dark:text-white/70 mb-4">
              Bu kaydı silmek istediğine emin misin? Bu işlem geri alınamaz.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-sm text-gray-500 dark:text-white/50 hover:text-gray-800 dark:hover:text-white transition"
              >
                Vazgeç
              </button>
              <form action={action}>
                <button
                  type="submit"
                  className="rounded-lg bg-red-600 text-white px-4 py-1.5 text-sm font-medium hover:bg-red-700 transition"
                >
                  Evet, sil
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
