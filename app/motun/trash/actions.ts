"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { restoreFolderTree, restoreBoardContents } from "@/lib/motun/soft-delete";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export async function purgeOldTrash() {
  const supabase = await createClient();
  const cutoff = new Date(Date.now() - THIRTY_DAYS_MS).toISOString();

  await Promise.all([
    supabase.from("entries").delete().lt("deleted_at", cutoff),
    supabase.from("todo_items").delete().lt("deleted_at", cutoff),
    supabase.from("folders").delete().lt("deleted_at", cutoff),
    supabase.from("plan_items").delete().lt("deleted_at", cutoff),
    supabase.from("plans").delete().lt("deleted_at", cutoff),
    supabase.from("calendar_events").delete().lt("deleted_at", cutoff),
  ]);

  // Boards can't be blindly hard-deleted on a timer: FK cascade would also
  // wipe any folder/entry/todo that was individually restored out of a
  // deleted board and is no longer meant to be trash. Only purge boards
  // that have no remaining active (non-deleted) descendants.
  const { data: candidateBoards } = await supabase
    .from("boards")
    .select("id")
    .lt("deleted_at", cutoff);

  for (const board of candidateBoards ?? []) {
    const [{ count: activeFolders }, { count: activeEntries }, { count: activeTodos }] = await Promise.all([
      supabase.from("folders").select("id", { count: "exact", head: true }).eq("board_id", board.id).is("deleted_at", null),
      supabase.from("entries").select("id", { count: "exact", head: true }).eq("board_id", board.id).is("deleted_at", null),
      supabase.from("todo_items").select("id", { count: "exact", head: true }).eq("board_id", board.id).is("deleted_at", null),
    ]);

    if (!activeFolders && !activeEntries && !activeTodos) {
      await supabase.from("boards").delete().eq("id", board.id);
    }
  }
}

export async function restoreEntry(id: string) {
  const supabase = await createClient();
  await supabase.from("entries").update({ deleted_at: null }).eq("id", id);
  revalidatePath("/motun/trash");
  revalidatePath("/motun", "layout");
}

export async function restoreTodo(id: string) {
  const supabase = await createClient();
  await supabase.from("todo_items").update({ deleted_at: null }).eq("id", id);
  revalidatePath("/motun/trash");
  revalidatePath("/motun", "layout");
}

export async function restoreFolder(id: string) {
  const supabase = await createClient();
  await restoreFolderTree(supabase, id);
  revalidatePath("/motun/trash");
  revalidatePath("/motun", "layout");
}

export async function restoreBoard(id: string) {
  const supabase = await createClient();
  await supabase.from("boards").update({ deleted_at: null }).eq("id", id);
  await restoreBoardContents(supabase, id);
  revalidatePath("/motun/trash");
  revalidatePath("/motun", "layout");
}

export async function permanentDeleteEntry(id: string) {
  const supabase = await createClient();
  await supabase.from("entries").delete().eq("id", id);
  revalidatePath("/motun/trash");
}

export async function permanentDeleteTodo(id: string) {
  const supabase = await createClient();
  await supabase.from("todo_items").delete().eq("id", id);
  revalidatePath("/motun/trash");
}

export async function permanentDeleteFolder(id: string) {
  const supabase = await createClient();
  await supabase.from("folders").delete().eq("id", id);
  revalidatePath("/motun/trash");
}

export async function permanentDeleteBoard(id: string) {
  const supabase = await createClient();
  await supabase.from("boards").delete().eq("id", id);
  revalidatePath("/motun/trash");
}

export async function restorePlan(id: string) {
  const supabase = await createClient();
  await supabase.from("plan_items").update({ deleted_at: null }).eq("plan_id", id);
  await supabase.from("plans").update({ deleted_at: null }).eq("id", id);
  revalidatePath("/motun/trash");
  revalidatePath("/motun", "layout");
}

export async function permanentDeletePlan(id: string) {
  const supabase = await createClient();
  await supabase.from("plans").delete().eq("id", id);
  revalidatePath("/motun/trash");
}

export async function restorePlanItem(id: string) {
  const supabase = await createClient();
  await supabase.from("plan_items").update({ deleted_at: null }).eq("id", id);
  revalidatePath("/motun/trash");
  revalidatePath("/motun", "layout");
}

export async function permanentDeletePlanItem(id: string) {
  const supabase = await createClient();
  await supabase.from("plan_items").delete().eq("id", id);
  revalidatePath("/motun/trash");
}

export async function restoreEvent(id: string) {
  const supabase = await createClient();
  await supabase.from("calendar_events").update({ deleted_at: null }).eq("id", id);
  revalidatePath("/motun/trash");
  revalidatePath("/motun", "layout");
}

export async function permanentDeleteEvent(id: string) {
  const supabase = await createClient();
  await supabase.from("calendar_events").delete().eq("id", id);
  revalidatePath("/motun/trash");
}
