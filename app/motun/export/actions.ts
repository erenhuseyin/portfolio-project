"use server";

import { createClient } from "@/lib/supabase/server";

export async function exportAllData() {
  const supabase = await createClient();

  const [boards, folders, entries, todoItems, templates] = await Promise.all([
    supabase.from("boards").select("*").is("deleted_at", null),
    supabase.from("folders").select("*").is("deleted_at", null),
    supabase.from("entries").select("*").is("deleted_at", null),
    supabase.from("todo_items").select("*").is("deleted_at", null),
    supabase.from("templates").select("*"),
  ]);

  return {
    exported_at: new Date().toISOString(),
    boards: boards.data ?? [],
    folders: folders.data ?? [],
    entries: entries.data ?? [],
    todo_items: todoItems.data ?? [],
    templates: templates.data ?? [],
  };
}
