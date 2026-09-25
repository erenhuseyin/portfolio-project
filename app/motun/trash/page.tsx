import { createClient } from "@/lib/supabase/server";
import DeleteButton from "@/components/motun/delete-button";
import {
  purgeOldTrash,
  restoreEntry,
  restoreTodo,
  restoreFolder,
  restoreBoard,
  restorePlan,
  restorePlanItem,
  restoreEvent,
  permanentDeleteEntry,
  permanentDeleteTodo,
  permanentDeleteFolder,
  permanentDeleteBoard,
  permanentDeletePlan,
  permanentDeletePlanItem,
  permanentDeleteEvent,
} from "./actions";
import { formatMonthTR } from "@/lib/motun/date";

type TrashRow = { id: string; title: string; deleted_at: string };

export default async function TrashPage() {
  await purgeOldTrash();
  const supabase = await createClient();

  const [
    { data: boards },
    { data: folders },
    { data: entries },
    { data: todos },
    { data: plans },
    { data: planItems },
    { data: events },
  ] = await Promise.all([
    supabase
      .from("boards")
      .select("id, title, deleted_at")
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false }),
    supabase
      .from("folders")
      .select("id, title, deleted_at")
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false }),
    supabase
      .from("entries")
      .select("id, title, deleted_at")
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false }),
    supabase
      .from("todo_items")
      .select("id, title, deleted_at")
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false }),
    supabase
      .from("plans")
      .select("id, title, period_type, period_start, deleted_at")
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false }),
    supabase
      .from("plan_items")
      .select("id, body, deleted_at")
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false })
      .limit(100),
    supabase
      .from("calendar_events")
      .select("id, title, deleted_at")
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false }),
  ]);

  const boardRows = (boards ?? []) as TrashRow[];
  const folderRows = (folders ?? []) as TrashRow[];
  const entryRows = (entries ?? []) as TrashRow[];
  const todoRows = (todos ?? []) as TrashRow[];
  const planRows: TrashRow[] = (
    (plans ?? []) as { id: string; title: string; period_type: string; period_start: string | null; deleted_at: string }[]
  ).map((p) => ({
    id: p.id,
    deleted_at: p.deleted_at,
    title:
      p.title ||
      (p.period_type === "routine"
        ? "Haftalık rutin"
        : p.period_type === "week"
          ? `Hafta ${p.period_start}`
          : p.period_type === "month"
            ? `Ay ${p.period_start ? formatMonthTR(p.period_start) : ""}`
            : `Yıl ${p.period_start?.slice(0, 4) ?? ""}`),
  }));
  const planItemRows: TrashRow[] = (
    (planItems ?? []) as { id: string; body: string; deleted_at: string }[]
  ).map((p) => ({ id: p.id, title: p.body, deleted_at: p.deleted_at }));
  const eventRows = (events ?? []) as TrashRow[];
  const isEmpty =
    !boardRows.length &&
    !folderRows.length &&
    !entryRows.length &&
    !todoRows.length &&
    !planRows.length &&
    !planItemRows.length &&
    !eventRows.length;

  return (
    <div>
      <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Çöp Kutusu</h1>
      <p className="text-sm text-gray-400 dark:text-white/30 mb-6">
        Silinen öğeler burada 30 gün saklanır, sonra otomatik olarak kalıcı silinir.
      </p>

      {isEmpty && (
        <p className="text-sm text-gray-400 dark:text-white/30 text-center py-16">Çöp kutusu boş.</p>
      )}

      <TrashSection
        title="Panolar"
        rows={boardRows}
        restore={restoreBoard}
        permaDelete={permanentDeleteBoard}
      />
      <TrashSection
        title="Klasörler"
        rows={folderRows}
        restore={restoreFolder}
        permaDelete={permanentDeleteFolder}
      />
      <TrashSection
        title="Notlar"
        rows={entryRows}
        restore={restoreEntry}
        permaDelete={permanentDeleteEntry}
      />
      <TrashSection
        title="Görevler"
        rows={todoRows}
        restore={restoreTodo}
        permaDelete={permanentDeleteTodo}
      />
      <TrashSection
        title="Planlar"
        rows={planRows}
        restore={restorePlan}
        permaDelete={permanentDeletePlan}
      />
      <TrashSection
        title="Plan maddeleri"
        rows={planItemRows}
        restore={restorePlanItem}
        permaDelete={permanentDeletePlanItem}
      />
      <TrashSection
        title="Takvim"
        rows={eventRows}
        restore={restoreEvent}
        permaDelete={permanentDeleteEvent}
      />
    </div>
  );
}

function TrashSection({
  title,
  rows,
  restore,
  permaDelete,
}: {
  title: string;
  rows: TrashRow[];
  restore: (id: string) => Promise<void>;
  permaDelete: (id: string) => Promise<void>;
}) {
  if (rows.length === 0) return null;

  return (
    <div className="mb-6">
      <h2 className="text-sm font-medium text-gray-500 dark:text-white/50 mb-2">{title}</h2>
      <div className="flex flex-col gap-2">
        {rows.map((row) => (
          <div
            key={row.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-white/10 px-4 py-3"
          >
            <div className="min-w-0">
              <p className="truncate text-sm text-gray-900 dark:text-white">{row.title}</p>
              <p className="text-xs text-gray-400 dark:text-white/30">
                Silindi: {new Date(row.deleted_at).toLocaleDateString("tr-TR")}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <form action={restore.bind(null, row.id)}>
                <button
                  type="submit"
                  className="text-sm text-gray-500 dark:text-white/50 hover:text-gray-800 dark:hover:text-white transition"
                >
                  Geri getir
                </button>
              </form>
              <DeleteButton action={permaDelete.bind(null, row.id)} label="Kalıcı sil" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
