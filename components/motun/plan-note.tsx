"use client";

import { useState } from "react";
import RichEditor from "@/components/motun/rich-editor";
import { updatePlanNote } from "@/app/motun/plans/actions";
import type { PlanPeriodType } from "@/lib/motun/types";

export default function PlanNote({
  period,
  periodStart,
  note,
}: {
  period: PlanPeriodType;
  periodStart: string | null;
  note: string;
}) {
  const [content, setContent] = useState(note);

  return (
    <form action={updatePlanNote.bind(null, period, periodStart)} className="flex flex-col gap-2">
      <input type="hidden" name="note" value={content} />
      <RichEditor content={content} onChange={setContent} />
      <button
        type="submit"
        className="self-start rounded-lg bg-gray-900 dark:bg-white/10 text-white px-4 py-2 text-sm font-medium hover:bg-gray-950 dark:hover:bg-white/20 transition"
      >
        Notu kaydet
      </button>
    </form>
  );
}
