"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getErrorMessage, validateString } from "@/lib/utils";
import { softDeleteFolderTree } from "@/lib/motun/soft-delete";
import type { Folder } from "@/lib/motun/types";

function folderTarget(boardId: string, parentId: string | null) {
  return parentId ? `/motun/boards/${boardId}/folders/${parentId}` : `/motun/boards/${boardId}`;
}

export async function createFolder(boardId: string, parentId: string | null, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const target = folderTarget(boardId, parentId);

  if (!validateString(title, 100)) {
    redirect(`${target}?error=${encodeURIComponent("Başlık gerekli.")}`);
  }

  const supabase = await createClient();

  let siblingCountQuery = supabase
    .from("folders")
    .select("id", { count: "exact", head: true })
    .eq("board_id", boardId)
    .is("deleted_at", null);
  siblingCountQuery = parentId ? siblingCountQuery.eq("parent_id", parentId) : siblingCountQuery.is("parent_id", null);
  const { count } = await siblingCountQuery;

  const { data, error } = await supabase
    .from("folders")
    .insert({ board_id: boardId, parent_id: parentId, title, position: count ?? 0 })
    .select("id")
    .single();

  if (error || !data) {
    redirect(`${target}?error=${encodeURIComponent(getErrorMessage(error))}`);
  }

  revalidatePath(`/motun/boards/${boardId}`, "layout");
  revalidatePath("/motun");
  redirect(`/motun/boards/${boardId}/folders/${data.id}`);
}

export async function updateFolder(boardId: string, folderId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();

  if (!validateString(title, 100)) {
    redirect(
      `/motun/boards/${boardId}/folders/${folderId}/edit?error=${encodeURIComponent("Başlık gerekli.")}`
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.from("folders").update({ title }).eq("id", folderId);

  if (error) {
    redirect(
      `/motun/boards/${boardId}/folders/${folderId}/edit?error=${encodeURIComponent(getErrorMessage(error))}`
    );
  }

  revalidatePath(`/motun/boards/${boardId}`, "layout");
  revalidatePath("/motun");
  redirect(`/motun/boards/${boardId}/folders/${folderId}`);
}

export async function deleteFolder(boardId: string, folderId: string, parentId: string | null) {
  const supabase = await createClient();
  await softDeleteFolderTree(supabase, boardId, folderId);
  revalidatePath(`/motun/boards/${boardId}`, "layout");
  revalidatePath("/motun");
  redirect(folderTarget(boardId, parentId));
}

export async function moveFolderToRoot(boardId: string, folderId: string) {
  const supabase = await createClient();
  const { data: all } = await supabase
    .from("folders")
    .select("id, parent_id, position")
    .eq("board_id", boardId)
    .is("deleted_at", null);

  const rows = (all ?? []) as { id: string; parent_id: string | null; position: number }[];
  const folder = rows.find((f) => f.id === folderId);
  if (!folder || folder.parent_id === null) return;

  const rootSiblingCount = rows.filter((f) => f.parent_id === null).length;
  await supabase
    .from("folders")
    .update({ parent_id: null, position: rootSiblingCount })
    .eq("id", folderId);

  revalidatePath(`/motun/boards/${boardId}`, "layout");
  revalidatePath("/motun");
}

export async function reorderFolder(boardId: string, folderId: string, targetId: string) {
  if (folderId === targetId) return;

  const supabase = await createClient();
  // Tam satırları çekiyoruz (sadece id/parent_id/position değil): upsert, NOT NULL
  // sütunları (title, board_id...) her satırda bulmak istiyor, aksi halde
  // INSERT ... ON CONFLICT DO UPDATE denemesi bu sütunlar eksik diye patlar.
  const { data: all } = await supabase
    .from("folders")
    .select("*")
    .eq("board_id", boardId)
    .is("deleted_at", null);

  const rows = (all ?? []) as Folder[];
  const folder = rows.find((f) => f.id === folderId);
  const target = rows.find((f) => f.id === targetId);
  if (!folder || !target || folder.parent_id !== target.parent_id) return;

  const siblings = rows
    .filter((f) => f.parent_id === folder.parent_id && f.id !== folderId)
    .sort((a, b) => a.position - b.position);

  const targetIndex = siblings.findIndex((f) => f.id === targetId);
  siblings.splice(targetIndex, 0, folder);

  const reordered = siblings.map((f, i) => ({ ...f, position: i }));

  await supabase.from("folders").upsert(reordered);

  revalidatePath(`/motun/boards/${boardId}`, "layout");
  revalidatePath("/motun");
}
