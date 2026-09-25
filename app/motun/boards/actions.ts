"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getErrorMessage, validateString } from "@/lib/utils";
import { softDeleteBoardContents } from "@/lib/motun/soft-delete";

export async function createBoard(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!validateString(title, 100)) {
    redirect(`/motun/boards/new?error=${encodeURIComponent("Başlık gerekli (en fazla 100 karakter).")}`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("boards")
    .insert({ title, type: "not", description })
    .select("id")
    .single();

  if (error || !data) {
    redirect(`/motun/boards/new?error=${encodeURIComponent(getErrorMessage(error))}`);
  }

  revalidatePath("/motun");
  redirect(`/motun/boards/${data.id}`);
}

export async function updateBoard(id: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!validateString(title, 100)) {
    redirect(`/motun/boards/${id}/edit?error=${encodeURIComponent("Başlık gerekli (en fazla 100 karakter).")}`);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("boards").update({ title, description }).eq("id", id);

  if (error) {
    redirect(`/motun/boards/${id}/edit?error=${encodeURIComponent(getErrorMessage(error))}`);
  }

  revalidatePath("/motun");
  revalidatePath(`/motun/boards/${id}`);
  redirect(`/motun/boards/${id}`);
}

export async function deleteBoard(id: string) {
  const supabase = await createClient();
  await supabase.from("boards").update({ deleted_at: new Date().toISOString() }).eq("id", id);
  await softDeleteBoardContents(supabase, id);
  revalidatePath("/motun");
  redirect("/motun");
}

export async function togglePinnedBoard(id: string, pinned: boolean) {
  const supabase = await createClient();
  await supabase.from("boards").update({ pinned }).eq("id", id);
  revalidatePath("/motun");
}
