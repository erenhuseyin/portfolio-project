import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Board, Folder } from "@/lib/motun/types";

// All helpers are wrapped in React cache(), so within a single server render
// (root layout + board layout + page + nested server components) each query
// runs at most once instead of once per component that needs it.

export const getBoard = cache(async (id: string): Promise<Board | null> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("boards")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .single();
  return (data as Board) ?? null;
});

export const getBoards = cache(async (): Promise<Board[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("boards")
    .select("*")
    .is("deleted_at", null)
    .order("title", { ascending: true });
  return (data ?? []) as Board[];
});

/** Every live folder across all boards, ordered by position. */
export const getAllFolders = cache(async (): Promise<Folder[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("folders")
    .select("*")
    .is("deleted_at", null)
    .order("position", { ascending: true });
  return (data ?? []) as Folder[];
});

export async function getBoardFolders(boardId: string): Promise<Folder[]> {
  const all = await getAllFolders();
  return all.filter((f) => f.board_id === boardId);
}
