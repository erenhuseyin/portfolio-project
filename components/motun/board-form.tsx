"use client";

import type { Board } from "@/lib/motun/types";

export default function BoardForm({
  board,
  action,
  error,
}: {
  board?: Board;
  action: (formData: FormData) => void;
  error?: string;
}) {
  return (
    <form action={action} className="flex flex-col gap-4">
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <div>
        <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="title">
          Başlık
        </label>
        <input
          id="title"
          name="title"
          defaultValue={board?.title}
          required
          className="w-full rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
        />
      </div>

      <div>
        <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="description">
          Açıklama (opsiyonel)
        </label>
        <textarea
          id="description"
          name="description"
          defaultValue={board?.description}
          rows={3}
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
  );
}
