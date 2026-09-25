import TemplateForm from "@/components/motun/template-form";
import { createTemplate } from "../actions";

export default async function NewTemplatePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div>
      <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Yeni şablon</h1>
      <TemplateForm action={createTemplate} error={error} />
    </div>
  );
}
