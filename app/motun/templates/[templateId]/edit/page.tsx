import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Template } from "@/lib/motun/types";
import TemplateForm from "@/components/motun/template-form";
import { updateTemplate } from "../../actions";

export default async function EditTemplatePage({
  params,
  searchParams,
}: {
  params: Promise<{ templateId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { templateId } = await params;
  const { error } = await searchParams;

  const supabase = await createClient();
  const { data: template } = await supabase.from("templates").select("*").eq("id", templateId).single();

  if (!template) notFound();

  return (
    <div>
      <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Şablonu düzenle</h1>
      <TemplateForm
        template={template as Template}
        action={updateTemplate.bind(null, templateId)}
        error={error}
      />
    </div>
  );
}
