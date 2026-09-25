import { createClient } from "@/lib/supabase/server";
import type { Entry, Folder, TodoItem } from "@/lib/motun/types";
import { buildFolderOptions } from "@/lib/motun/folders";
import { localDateString } from "@/lib/motun/date";
import { sanitizeIlikeQuery } from "@/lib/motun/search";
import FolderCard from "@/components/motun/folder-card";
import EntryList from "@/components/motun/entry-list";
import TodoRow from "@/components/motun/todo-row";
import QuickAddTodo from "@/components/motun/quick-add-todo";
import MotunFilters from "@/components/motun/filters";
import { quickAddTodo } from "@/app/motun/todos/actions";

function groupByDueDate(todos: TodoItem[]) {
  const today = localDateString();
  const weekAheadStr = localDateString(new Date(), 7);

  const groups: { key: string; label: string; items: TodoItem[] }[] = [
    { key: "overdue", label: "Gecikmiş", items: [] },
    { key: "today", label: "Bugün", items: [] },
    { key: "week", label: "Bu hafta", items: [] },
    { key: "later", label: "Daha sonra", items: [] },
    { key: "nodate", label: "Tarihsiz", items: [] },
    { key: "done", label: "Tamamlandı", items: [] },
  ];

  for (const t of todos) {
    if (t.done) groups[5].items.push(t);
    else if (!t.due_date) groups[4].items.push(t);
    else if (t.due_date < today) groups[0].items.push(t);
    else if (t.due_date === today) groups[1].items.push(t);
    else if (t.due_date <= weekAheadStr) groups[2].items.push(t);
    else groups[3].items.push(t);
  }

  return groups;
}

export default async function BoardContents({
  boardId,
  folderId,
  actionHref,
  q,
  tag,
}: {
  boardId: string;
  folderId: string | null;
  actionHref: string;
  q?: string;
  tag?: string;
}) {
  const supabase = await createClient();
  const searching = Boolean(q || tag);

  const foldersPromise = searching
    ? Promise.resolve({ data: [] as Folder[] })
    : folderId
      ? supabase.from("folders").select("*").eq("parent_id", folderId).is("deleted_at", null).order("title")
      : supabase
          .from("folders")
          .select("*")
          .eq("board_id", boardId)
          .is("parent_id", null)
          .is("deleted_at", null)
          .order("title");

  const allFoldersPromise = supabase.from("folders").select("*").eq("board_id", boardId).is("deleted_at", null);

  let entriesQuery = supabase
    .from("entries")
    .select("*")
    .eq("board_id", boardId)
    .is("deleted_at", null)
    .order("pinned", { ascending: false })
    .order("updated_at", { ascending: false });

  if (!searching) {
    entriesQuery = folderId ? entriesQuery.eq("folder_id", folderId) : entriesQuery.is("folder_id", null);
  }
  if (tag) entriesQuery = entriesQuery.contains("tags", [tag]);
  if (q) {
    const safeQ = sanitizeIlikeQuery(q);
    if (safeQ) entriesQuery = entriesQuery.or(`title.ilike.%${safeQ}%,content.ilike.%${safeQ}%`);
  }

  // Alt görevler ebeveyniyle aynı folder_id'yi taşır (bkz. addSubtask / moveTodo),
  // bu yüzden ebeveyn + alt görevleri tek sorguda çekip JS'te ayırıyoruz —
  // eskiden ayrı bir `parent_id in (...)` turu daha vardı.
  const todosPromise = searching
    ? Promise.resolve({ data: [] as TodoItem[] })
    : (() => {
        const query = supabase
          .from("todo_items")
          .select("*")
          .eq("board_id", boardId)
          .is("deleted_at", null)
          .order("due_date", { ascending: true, nullsFirst: false })
          .order("created_at", { ascending: false });
        return folderId ? query.eq("folder_id", folderId) : query.is("folder_id", null);
      })();

  const [{ data: folderData }, { data: entryData }, { data: allFolderData }, { data: todoData }] =
    await Promise.all([foldersPromise, entriesQuery, allFoldersPromise, todosPromise]);

  const folders = (folderData ?? []) as Folder[];
  const entries = (entryData ?? []) as Entry[];
  const folderOptions = buildFolderOptions((allFolderData ?? []) as Folder[]);

  const allTodos = (todoData ?? []) as TodoItem[];
  const todos = allTodos.filter((t) => t.parent_id === null);

  const subtasksByParent = new Map<string, TodoItem[]>();
  for (const s of allTodos) {
    if (!s.parent_id) continue;
    const list = subtasksByParent.get(s.parent_id) ?? [];
    list.push(s);
    subtasksByParent.set(s.parent_id, list);
  }
  for (const list of Array.from(subtasksByParent.values())) {
    list.sort((a, b) => a.created_at.localeCompare(b.created_at));
  }

  const groups = groupByDueDate(todos);
  const isEmpty = folders.length === 0 && entries.length === 0 && todos.length === 0;

  return (
    <div>
      <MotunFilters actionHref={actionHref} q={q} tag={tag} />

      <div className="mt-6 flex flex-col gap-6">
        {folders.length > 0 && (
          <Section title="Klasörler">
            <div className="flex flex-col gap-3">
              {folders.map((f) => (
                <FolderCard key={f.id} boardId={boardId} folder={f} />
              ))}
            </div>
          </Section>
        )}

        {entries.length > 0 && (
          <Section title="Notlar">
            <EntryList boardId={boardId} entries={entries} folderOptions={folderOptions} />
          </Section>
        )}

        {!searching && (
          <Section title="Görevler">
            <QuickAddTodo action={quickAddTodo.bind(null, boardId, folderId)} />
            {todos.length > 0 && (
              <div className="mt-3 flex flex-col gap-3">
                {groups.map((group) => {
                  if (group.items.length === 0) return null;
                  const rows = group.items.map((todo) => (
                    <TodoRow
                      key={todo.id}
                      todo={todo}
                      boardId={boardId}
                      subtasks={subtasksByParent.get(todo.id) ?? []}
                    />
                  ));

                  if (group.key === "done") {
                    return (
                      <details key={group.key}>
                        <summary className="cursor-pointer text-xs font-medium text-gray-400 dark:text-white/30 uppercase tracking-wide">
                          {group.label} ({group.items.length})
                        </summary>
                        <div className="mt-3 flex flex-col gap-3">{rows}</div>
                      </details>
                    );
                  }

                  return (
                    <div key={group.key} className="flex flex-col gap-3">
                      <h4 className="text-xs font-medium text-gray-400 dark:text-white/30 uppercase tracking-wide">
                        {group.label}
                      </h4>
                      {rows}
                    </div>
                  );
                })}
              </div>
            )}
          </Section>
        )}

        {isEmpty && (
          <p className="text-sm text-gray-400 dark:text-white/30 text-center py-16">
            {searching ? "Bu filtrelere uyan kayıt yok." : "Burası boş."}
          </p>
        )}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-medium text-gray-500 dark:text-white/50 mb-2">{title}</h3>
      {children}
    </div>
  );
}
