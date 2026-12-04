"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { updatePlanNote } from "@/app/motun/plans/actions";
import type { PlanPeriodType } from "@/lib/motun/types";

// TipTap is the heaviest client dependency; load it only when the note is actually edited
// instead of on every Plans page view.
const RichEditor = dynamic(() => import("@/components/motun/rich-editor"), {
  ssr: false,
  loading: () => <div className="min-h-[140px] rounded-lg border border-gray-200 dark:border-white/10 animate-pulse" />,
});

export default function PlanNote({
  period,
  periodStart,
  note,
  preview,
}: {
  period: PlanPeriodType;
  periodStart: string | null;
  note: string;
  /** Server-rendered <RichView> of the note (keeps sanitize-html out of the client bundle). */
  preview: React.ReactNode;
}) {
  const [content, setContent] = useState(note);
  const [editing, setEditing] = useState(false);

  if (!editing) {
    return (
      <div className="flex flex-col gap-2">
        {note ? (
          preview
        ) : (
          <p className="text-sm text-gray-400 dark:text-white/30">Henüz not yok.</p>
        )}
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="self-start rounded-lg border border-gray-300 dark:border-white/10 px-4 py-2 text-sm text-gray-600 dark:text-white/60 hover:text-gray-900 dark:hover:text-white transition"
        >
          {note ? "Notu düzenle" : "Not ekle"}
        </button>
      </div>
    );
  }

  return (
    <form
      action={async (formData) => {
        await updatePlanNote(period, periodStart, formData);
        setEditing(false);
      }}
      className="flex flex-col gap-2"
    >
      <input type="hidden" name="note" value={content} />
      <RichEditor content={content} onChange={setContent} />
      <div className="flex items-center gap-3">
        <button
          type="submit"
          className="rounded-lg bg-gray-900 dark:bg-white/10 text-white px-4 py-2 text-sm font-medium hover:bg-gray-950 dark:hover:bg-white/20 transition"
        >
          Notu kaydet
        </button>
        <button
          type="button"
          onClick={() => {
            setContent(note);
            setEditing(false);
          }}
          className="text-sm text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
        >
          Vazgeç
        </button>
      </div>
    </form>
  );
}
