"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getErrorMessage, validateString } from "@/lib/utils";
import { sanitizeContent } from "@/lib/motun/sanitize";
import type { TemplateType } from "@/lib/motun/types";

function parseTemplateForm(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "entry") as TemplateType;
  const title = String(formData.get("title") ?? "").trim();
  const content = sanitizeContent(String(formData.get("content") ?? ""));
  return { name, type, title, content };
}

export async function createTemplate(formData: FormData) {
  const input = parseTemplateForm(formData);

  if (!validateString(input.name, 100)) {
    redirect(`/motun/templates/new?error=${encodeURIComponent("Şablon adı gerekli.")}`);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("templates").insert(input);

  if (error) {
    redirect(`/motun/templates/new?error=${encodeURIComponent(getErrorMessage(error))}`);
  }

  revalidatePath("/motun/templates");
  redirect("/motun/templates");
}

export async function updateTemplate(id: string, formData: FormData) {
  const input = parseTemplateForm(formData);

  if (!validateString(input.name, 100)) {
    redirect(`/motun/templates/${id}/edit?error=${encodeURIComponent("Şablon adı gerekli.")}`);
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("templates")
    .update({ name: input.name, title: input.title, content: input.content })
    .eq("id", id);

  if (error) {
    redirect(`/motun/templates/${id}/edit?error=${encodeURIComponent(getErrorMessage(error))}`);
  }

  revalidatePath("/motun/templates");
  redirect("/motun/templates");
}

export async function deleteTemplate(id: string) {
  const supabase = await createClient();
  await supabase.from("templates").delete().eq("id", id);
  revalidatePath("/motun/templates");
  redirect("/motun/templates");
}
