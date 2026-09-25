import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Board } from "@/lib/motun/types";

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
