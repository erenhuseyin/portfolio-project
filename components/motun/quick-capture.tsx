"use client";

import { useRef, useState } from "react";
import { quickCapture } from "@/app/motun/actions";
import { runAction } from "@/lib/motun/optimistic";

export default function QuickCapture({ boards }: { boards: { id: string; title: string }[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [type, setType] = useState<"entry" | "todo">("entry");
  const [boardId, setBoardId] = useState(boards[0]?.id ?? "");

  if (boards.length === 0) return null;

  return (
    <form
      ref={formRef}
      // onSubmit rather than action: React 19 resets action forms even when the save
      // failed, which would throw away what was typed.
      onSubmit={async (e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        if (await runAction(() => quickCapture(formData))) formRef.current?.reset();
      }}
      className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 dark:border-white/10 p-2"
    >
      <div className="flex rounded-lg border border-gray-200 dark:border-white/10 p-0.5 text-xs">
        {(["entry", "todo"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setType(t)}
            className={`rounded-md px-2.5 py-1 transition ${
              type === t
                ? "bg-gray-900 dark:bg-white/10 text-white"
                : "text-gray-500 dark:text-white/50 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            {t === "entry" ? "Not" : "Görev"}
          </button>
        ))}
      </div>

      <input type="hidden" name="type" value={type} />

      <input
        name="title"
        required
        maxLength={200}
        placeholder={type === "entry" ? "Hızlı not başlığı, Enter'a bas..." : "Hızlı görev, Enter'a bas..."}
        className="flex-1 min-w-0 basis-full sm:basis-auto sm:min-w-[12rem] rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
      />

      <select
        name="board_id"
        value={boardId}
        onChange={(e) => setBoardId(e.target.value)}
        aria-label="Pano"
        className="max-w-[10rem] rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-2 py-2 text-sm outline-none"
      >
        {boards.map((b) => (
          <option key={b.id} value={b.id}>
            {b.title}
          </option>
        ))}
      </select>

      <button
        type="submit"
        className="rounded-lg bg-gray-900 dark:bg-white/10 text-white px-4 py-2 text-sm font-medium hover:bg-gray-950 dark:hover:bg-white/20 transition"
      >
        Ekle
      </button>
    </form>
  );
}
