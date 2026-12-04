"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getErrorMessage, validateString } from "@/lib/utils";
import { sanitizeContent } from "@/lib/motun/sanitize";
import type { ActionResult } from "@/lib/motun/action-result";

export async function login(formData: FormData) {
  const email = formData.get("email");
  const password = formData.get("password");

  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    redirect(`/motun/login?error=${encodeURIComponent("E-posta ve şifre gerekli.")}`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/motun/login?error=${encodeURIComponent("Giriş bilgileri hatalı.")}`);
  }

  redirect("/motun");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/motun/login");
}

export async function quickCapture(formData: FormData): Promise<ActionResult> {
  const title = String(formData.get("title") ?? "").trim();
  const boardId = String(formData.get("board_id") ?? "");
  const type = String(formData.get("type") ?? "entry") === "todo" ? "todo" : "entry";

  if (!validateString(title, 200) || !boardId) return { error: "Başlık gerekli (en fazla 200 karakter)." };

  const supabase = await createClient();

  const { error } =
    type === "todo"
      ? await supabase.from("todo_items").insert({ board_id: boardId, title })
      : await supabase.from("entries").insert({ board_id: boardId, title, content: "", tags: [] });
  if (error) return { error: getErrorMessage(error) };

  revalidatePath("/motun");
  revalidatePath(`/motun/boards/${boardId}`, "layout");
  return {};
}

type EntryInput = {
  board_id: string;
  folder_id: string | null;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
};

function parseEntryForm(boardId: string, formData: FormData): EntryInput {
  const title = String(formData.get("title") ?? "").trim();
  const content = sanitizeContent(String(formData.get("content") ?? ""));
  const tagsRaw = String(formData.get("tags") ?? "");
  const tags = tagsRaw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const pinned = formData.get("pinned") === "on";
  const folderIdRaw = String(formData.get("folder_id") ?? "");
  const folder_id = folderIdRaw === "" ? null : folderIdRaw;

  return { board_id: boardId, folder_id, title, content, tags, pinned };
}

function entryTarget(boardId: string, folderId: string | null) {
  return folderId ? `/motun/boards/${boardId}/folders/${folderId}` : `/motun/boards/${boardId}`;
}

export async function createEntry(boardId: string, formData: FormData) {
  const input = parseEntryForm(boardId, formData);
  const backTarget = entryTarget(boardId, input.folder_id);

  if (!validateString(input.title, 200)) {
    redirect(`/motun/boards/${boardId}/entries/new?error=${encodeURIComponent("Başlık gerekli (en fazla 200 karakter).")}`);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("entries").insert(input);

  if (error) {
    redirect(`/motun/boards/${boardId}/entries/new?error=${encodeURIComponent(getErrorMessage(error))}`);
  }

  revalidatePath(`/motun/boards/${boardId}`, "layout");
  redirect(backTarget);
}

export async function updateEntry(boardId: string, id: string, formData: FormData) {
  const input = parseEntryForm(boardId, formData);

  if (!validateString(input.title, 200)) {
    redirect(
      `/motun/boards/${boardId}/entries/${id}/edit?error=${encodeURIComponent("Başlık gerekli (en fazla 200 karakter).")}`
    );
  }

  const supabase = await createClient();

  const { data: before } = await supabase
    .from("entries")
    .select("title, content, tags")
    .eq("id", id)
    .single();
  if (before) {
    await supabase.from("entry_versions").insert({
      entry_id: id,
      title: before.title,
      content: before.content,
      tags: before.tags,
    });
  }

  const { error } = await supabase
    .from("entries")
    .update({
      title: input.title,
      content: input.content,
      tags: input.tags,
      pinned: input.pinned,
      folder_id: input.folder_id,
    })
    .eq("id", id);

  if (error) {
    redirect(`/motun/boards/${boardId}/entries/${id}/edit?error=${encodeURIComponent(getErrorMessage(error))}`);
  }

  revalidatePath(`/motun/boards/${boardId}`, "layout");
  redirect(`/motun/boards/${boardId}/entries/${id}`);
}

export async function deleteEntry(boardId: string, id: string, folderId: string | null) {
  const supabase = await createClient();
  await supabase.from("entries").update({ deleted_at: new Date().toISOString() }).eq("id", id);
  revalidatePath(`/motun/boards/${boardId}`, "layout");
  redirect(entryTarget(boardId, folderId));
}

export async function restoreEntryVersion(boardId: string, entryId: string, versionId: string) {
  const supabase = await createClient();
  const { data: version } = await supabase
    .from("entry_versions")
    .select("title, content, tags")
    .eq("id", versionId)
    .single();

  if (version) {
    await supabase
      .from("entries")
      .update({ title: version.title, content: version.content, tags: version.tags })
      .eq("id", entryId);
  }

  revalidatePath(`/motun/boards/${boardId}`, "layout");
  redirect(`/motun/boards/${boardId}/entries/${entryId}`);
}

export async function togglePinned(boardId: string, id: string, pinned: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("entries").update({ pinned }).eq("id", id);
  if (error) return { error: getErrorMessage(error) };
  revalidatePath(`/motun/boards/${boardId}`, "layout");
  return {};
}

export async function moveEntry(boardId: string, id: string, folderId: string | null): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("entries").update({ folder_id: folderId }).eq("id", id);
  if (error) return { error: getErrorMessage(error) };
  revalidatePath(`/motun/boards/${boardId}`, "layout");
  return {};
}

export async function bulkMoveEntries(
  boardId: string,
  ids: string[],
  folderId: string | null
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("entries").update({ folder_id: folderId }).in("id", ids);
  if (error) return { error: getErrorMessage(error) };
  revalidatePath(`/motun/boards/${boardId}`, "layout");
  return {};
}

export async function bulkDeleteEntries(boardId: string, ids: string[]): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("entries")
    .update({ deleted_at: new Date().toISOString() })
    .in("id", ids);
  if (error) return { error: getErrorMessage(error) };
  revalidatePath(`/motun/boards/${boardId}`, "layout");
  return {};
}

export async function bulkTagEntries(boardId: string, ids: string[], tag: string): Promise<{ error?: string }> {
  const cleanTag = tag.trim();
  if (!cleanTag) return {};

  const supabase = await createClient();
  const { data, error: selectError } = await supabase.from("entries").select("id, tags").in("id", ids);
  if (selectError) return { error: getErrorMessage(selectError) };

  const results = await Promise.all(
    (data ?? []).map((row: { id: string; tags: string[] }) => {
      if (row.tags.includes(cleanTag)) return Promise.resolve({ error: null });
      return supabase
        .from("entries")
        .update({ tags: [...row.tags, cleanTag] })
        .eq("id", row.id);
    })
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) return { error: getErrorMessage(failed.error) };

  revalidatePath(`/motun/boards/${boardId}`, "layout");
  return {};
}
