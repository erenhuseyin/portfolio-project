"use client";

import { useRef, useState } from "react";
import { EVENT_KINDS, EVENT_KIND_COLOR, eventKindLabel, type CalendarEvent } from "@/lib/motun/types";
import { formatDateTR } from "@/lib/motun/date";
import { addEvent, updateEvent, deleteEvent } from "@/app/motun/calendar/actions";

export default function CalendarDayPanel({ date, events }: { date: string; events: CalendarEvent[] }) {
  return (
    <div className="mt-4 rounded-xl border border-gray-200 dark:border-white/10 p-4">
      <h2 className="text-sm font-medium text-gray-500 dark:text-white/50 mb-3">{formatDateTR(date)}</h2>

      {events.length > 0 && (
        <div className="mb-4 flex flex-col divide-y divide-gray-100 dark:divide-white/5">
          {events.map((ev) => (
            <EventRow key={ev.id} event={ev} />
          ))}
        </div>
      )}

      <EventFields mode="add" date={date} />
    </div>
  );
}

function EventRow({ event }: { event: CalendarEvent }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <div className="py-2">
        <EventFields mode="edit" event={event} date={event.event_date} onDone={() => setEditing(false)} />
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="mt-1 text-xs text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white"
        >
          Vazgeç
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-start justify-between gap-2 py-2">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded px-1.5 py-0.5 text-xs ${EVENT_KIND_COLOR[event.kind]}`}>
            {eventKindLabel(event.kind)}
          </span>
          <span className="text-sm text-gray-800 dark:text-white/80">{event.title}</span>
          {event.recurring_yearly && <span className="text-xs text-gray-400 dark:text-white/30">🔁 her yıl</span>}
        </div>
        {event.note && (
          <p className="mt-1 whitespace-pre-wrap text-xs text-gray-500 dark:text-white/40">{event.note}</p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-xs text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
        >
          Düzenle
        </button>
        <form action={deleteEvent.bind(null, event.id)}>
          <button type="submit" className="text-xs text-gray-400 dark:text-white/30 hover:text-red-500 transition">
            Sil
          </button>
        </form>
      </div>
    </div>
  );
}

function EventFields({
  mode,
  date,
  event,
  onDone,
}: {
  mode: "add" | "edit";
  date: string;
  event?: CalendarEvent;
  onDone?: () => void;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const inputCls =
    "rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30";

  return (
    <form
      ref={ref}
      action={async (formData) => {
        if (mode === "edit" && event) await updateEvent(event.id, formData);
        else await addEvent(formData);
        onDone?.();
        if (mode === "add") ref.current?.reset();
      }}
      className="flex flex-col gap-2"
    >
      <div className="flex flex-wrap gap-2">
        <input
          name="title"
          required
          maxLength={200}
          defaultValue={event?.title ?? ""}
          placeholder="Başlık"
          className={`flex-1 min-w-[10rem] ${inputCls}`}
        />
        <input type="date" name="event_date" defaultValue={event?.event_date ?? date} className={inputCls} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select name="kind" defaultValue={event?.kind ?? "ozel"} className={inputCls}>
          {EVENT_KINDS.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-white/60">
          <input type="checkbox" name="recurring_yearly" defaultChecked={event?.recurring_yearly} className="rounded" />
          Her yıl tekrar
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-white/60">
          <span>Kaç gün önce haber ver</span>
          <input
            type="number"
            name="remind_days_before"
            min={0}
            max={365}
            defaultValue={event?.remind_days_before ?? 3}
            className={`w-16 ${inputCls}`}
          />
        </label>
      </div>

      <textarea
        name="note"
        rows={2}
        maxLength={2000}
        defaultValue={event?.note ?? ""}
        placeholder="Not (opsiyonel)"
        className={inputCls}
      />

      <button
        type="submit"
        className="self-start rounded-lg bg-gray-900 dark:bg-white/10 text-white px-4 py-2 text-sm font-medium hover:bg-gray-950 dark:hover:bg-white/20 transition"
      >
        {mode === "edit" ? "Kaydet" : "Ekle"}
      </button>
    </form>
  );
}
