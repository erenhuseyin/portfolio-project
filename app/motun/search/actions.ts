"use server";

import { createClient } from "@/lib/supabase/server";
import { sanitizeIlikeQuery } from "@/lib/motun/search";

export type SearchResultType = "board" | "folder" | "entry" | "todo" | "plan" | "event";

export type SearchResult = {
  type: SearchResultType;
  id: string;
  title: string;
  href: string;
};

export async function searchEverything(query: string): Promise<SearchResult[]> {
  const safeQ = sanitizeIlikeQuery(query);
  if (!safeQ) return [];

  const supabase = await createClient();

  const [boards, folders, entries, todos, plans, events] = await Promise.all([
    supabase.from("boards").select("id, title").is("deleted_at", null).ilike("title", `%${safeQ}%`).limit(6),
    supabase
      .from("folders")
      .select("id, title, board_id")
      .is("deleted_at", null)
      .ilike("title", `%${safeQ}%`)
      .limit(6),
    supabase
      .from("entries")
      .select("id, title, board_id")
      .is("deleted_at", null)
      .ilike("title", `%${safeQ}%`)
      .limit(6),
    supabase
      .from("todo_items")
      .select("id, title, board_id")
      .is("deleted_at", null)
      .ilike("title", `%${safeQ}%`)
      .limit(6),
    supabase
      .from("plans")
      .select("id, title, period_type, period_start")
      .is("deleted_at", null)
      .neq("title", "")
      .ilike("title", `%${safeQ}%`)
      .limit(6),
    supabase
      .from("calendar_events")
      .select("id, title, event_date")
      .is("deleted_at", null)
      .ilike("title", `%${safeQ}%`)
      .limit(6),
  ]);

  const results: SearchResult[] = [];

  (boards.data ?? []).forEach((b) =>
    results.push({ type: "board", id: b.id, title: b.title, href: `/motun/boards/${b.id}` })
  );
  (folders.data ?? []).forEach((f) =>
    results.push({
      type: "folder",
      id: f.id,
      title: f.title,
      href: `/motun/boards/${f.board_id}/folders/${f.id}`,
    })
  );
  (entries.data ?? []).forEach((e) =>
    results.push({
      type: "entry",
      id: e.id,
      title: e.title,
      href: `/motun/boards/${e.board_id}/entries/${e.id}`,
    })
  );
  (todos.data ?? []).forEach((t) =>
    results.push({
      type: "todo",
      id: t.id,
      title: t.title,
      href: `/motun/boards/${t.board_id}/todos/${t.id}`,
    })
  );
  (plans.data ?? []).forEach((p) => {
    const href =
      p.period_type === "routine"
        ? "/motun/plans?period=routine"
        : `/motun/plans?period=${p.period_type}&start=${p.period_start}`;
    results.push({ type: "plan", id: p.id, title: p.title, href });
  });
  (events.data ?? []).forEach((e) =>
    results.push({
      type: "event",
      id: e.id,
      title: e.title,
      href: `/motun/calendar?month=${String(e.event_date).slice(0, 7)}&day=${e.event_date}`,
    })
  );

  return results;
}
