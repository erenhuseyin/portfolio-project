"use client";

import { useRouter, useSearchParams } from "next/navigation";

export default function TemplatePicker({
  templates,
  currentTemplateId,
}: {
  templates: { id: string; name: string }[];
  currentTemplateId?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  if (templates.length === 0) return null;

  function handleChange(id: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (id) params.set("template", id);
    else params.delete("template");
    router.push(`?${params.toString()}`);
  }

  return (
    <select
      value={currentTemplateId ?? ""}
      onChange={(e) => handleChange(e.target.value)}
      className="rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-1.5 text-sm outline-none"
    >
      <option value="">Şablon seç...</option>
      {templates.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name}
        </option>
      ))}
    </select>
  );
}
