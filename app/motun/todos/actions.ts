"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getErrorMessage, validateString } from "@/lib/utils";
import { sanitizeContent } from "@/lib/motun/sanitize";
import type { Priority, Recurrence } from "@/lib/motun/types";
import type { ActionResult } from "@/lib/motun/action-result";

type TodoInput = {
  board_id: string;
  folder_id: string | null;
  title: string;
  description: string;
  priority: Priority;
  due_date: string | null;
  recurrence: Recurrence;
  done: boolean;
};

function parseTodoForm(boardId: string, formData: FormData): TodoInput {
  const title = String(formData.get("title") ?? "").trim();
  const description = sanitizeContent(String(formData.get("description") ?? ""));
  const priorityRaw = String(formData.get("priority") ?? "orta");
  const priority: Priority = priorityRaw === "dusuk" || priorityRaw === "yuksek" ? priorityRaw : "orta";
  const dueDateRaw = String(formData.get("due_date") ?? "");
  const due_date = dueDateRaw === "" ? null : dueDateRaw;
  const recurrenceRaw = String(formData.get("recurrence") ?? "none");
  const recurrence: Recurrence =
    recurrenceRaw === "daily" || recurrenceRaw === "weekly" || recurrenceRaw === "monthly"
      ? recurrenceRaw
      : "none";
  const done = formData.get("done") === "on";
  const folderIdRaw = String(formData.get("folder_id") ?? "");
  const folder_id = folderIdRaw === "" ? null : folderIdRaw;

  return { board_id: boardId, folder_id, title, description, priority, due_date, recurrence, done };
}

function todoTarget(boardId: string, folderId: string | null) {
  return folderId ? `/motun/boards/${boardId}/folders/${folderId}` : `/motun/boards/${boardId}`;
}

function nextDueDate(dueDate: string, recurrence: Recurrence): string | null {
  const [y, m, day] = dueDate.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1, day));
  if (recurrence === "daily") d.setUTCDate(d.getUTCDate() + 1);
  else if (recurrence === "weekly") d.setUTCDate(d.getUTCDate() + 7);
  else if (recurrence === "monthly") d.setUTCMonth(d.getUTCMonth() + 1);
  else return null;
  return d.toISOString().slice(0, 10);
}

export async function createTodo(boardId: string, formData: FormData) {
  const input = parseTodoForm(boardId, formData);
  const backTarget = todoTarget(boardId, input.folder_id);

  if (!validateString(input.title, 200)) {
    redirect(
      `/motun/boards/${boardId}/todos/new?error=${encodeURIComponent("Başlık gerekli (en fazla 200 karakter).")}`
    );
  }

  const supabase = await createClient();
  const { data: created, error } = await supabase
    .from("todo_items")
    .insert(input)
    .select("id")
    .single();

  if (error || !created) {
    redirect(
      `/motun/boards/${boardId}/todos/new?error=${encodeURIComponent(
        error ? getErrorMessage(error) : "Görev oluşturulamadı."
      )}`
    );
  }

  const subtaskTitles = formData
    .getAll("subtasks")
    .map((value) => String(value).trim())
    .filter((title) => title.length > 0 && title.length <= 200)
    .slice(0, 50);

  if (subtaskTitles.length > 0) {
    await supabase.from("todo_items").insert(
      subtaskTitles.map((title) => ({
        board_id: input.board_id,
        folder_id: input.folder_id,
        parent_id: created.id,
        title,
      }))
    );
  }

  revalidatePath(`/motun/boards/${boardId}`, "layout");
  redirect(backTarget);
}

export async function updateTodo(boardId: string, id: string, formData: FormData) {
  const input = parseTodoForm(boardId, formData);

  if (!validateString(input.title, 200)) {
    redirect(
      `/motun/boards/${boardId}/todos/${id}/edit?error=${encodeURIComponent("Başlık gerekli (en fazla 200 karakter).")}`
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("todo_items")
    .update({
      title: input.title,
      description: input.description,
      priority: input.priority,
      due_date: input.due_date,
      recurrence: input.recurrence,
      done: input.done,
      folder_id: input.folder_id,
    })
    .eq("id", id);

  if (error) {
    redirect(`/motun/boards/${boardId}/todos/${id}/edit?error=${encodeURIComponent(getErrorMessage(error))}`);
  }

  revalidatePath(`/motun/boards/${boardId}`, "layout");
  redirect(`/motun/boards/${boardId}/todos/${id}`);
}

export async function deleteTodo(boardId: string, id: string, folderId: string | null) {
  const supabase = await createClient();
  const now = new Date().toISOString();
  await supabase.from("todo_items").update({ deleted_at: now }).eq("id", id);
  await supabase.from("todo_items").update({ deleted_at: now }).eq("parent_id", id);
  revalidatePath(`/motun/boards/${boardId}`, "layout");
  redirect(todoTarget(boardId, folderId));
}

/** Form-action variant (todo detail page). */
export async function toggleTodoDone(boardId: string, id: string, done: boolean) {
  await setTodoDone(boardId, id, done);
}

export async function setTodoDone(boardId: string, id: string, done: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("todo_items").update({ done }).eq("id", id);
  if (error) return { error: getErrorMessage(error) };

  if (done) {
    const { data: todo } = await supabase
      .from("todo_items")
      .select("board_id, folder_id, title, description, priority, due_date, recurrence, parent_id")
      .eq("id", id)
      .single();

    if (todo && todo.recurrence !== "none" && todo.due_date) {
      const next = nextDueDate(todo.due_date, todo.recurrence as Recurrence);
      if (next) {
        await supabase.from("todo_items").insert({
          board_id: todo.board_id,
          folder_id: todo.folder_id,
          parent_id: todo.parent_id,
          title: todo.title,
          description: todo.description,
          priority: todo.priority,
          due_date: next,
          recurrence: todo.recurrence,
          done: false,
        });
      }
    }
  }

  revalidatePath(`/motun/boards/${boardId}`, "layout");
  return {};
}

export async function quickAddTodo(boardId: string, folderId: string | null, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const target = todoTarget(boardId, folderId);
  if (!validateString(title, 200)) {
    redirect(target);
  }

  const supabase = await createClient();
  await supabase.from("todo_items").insert({ board_id: boardId, folder_id: folderId, title });

  revalidatePath(`/motun/boards/${boardId}`, "layout");
  redirect(target);
}

export async function addSubtask(boardId: string, parentId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!validateString(title, 200)) return;

  const supabase = await createClient();
  const { data: parent } = await supabase
    .from("todo_items")
    .select("board_id, folder_id")
    .eq("id", parentId)
    .single();
  if (!parent) return;

  await supabase.from("todo_items").insert({
    board_id: parent.board_id,
    folder_id: parent.folder_id,
    parent_id: parentId,
    title,
  });

  revalidatePath(`/motun/boards/${boardId}`, "layout");
}

export async function moveTodo(boardId: string, id: string, folderId: string | null): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("todo_items").update({ folder_id: folderId }).eq("id", id);
  if (error) return { error: getErrorMessage(error) };
  // Alt görevler ebeveyniyle aynı klasörde durmalı.
  await supabase.from("todo_items").update({ folder_id: folderId }).eq("parent_id", id);
  revalidatePath(`/motun/boards/${boardId}`, "layout");
  return {};
}
