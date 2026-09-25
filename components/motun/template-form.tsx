"use client";

import { useState } from "react";
import type { Template } from "@/lib/motun/types";
import RichEditor from "@/components/motun/rich-editor";

export default function TemplateForm({
  template,
  action,
  error,
}: {
  template?: Template;
  action: (formData: FormData) => void;
  error?: string;
}) {
  const [content, setContent] = useState(template?.content ?? "");

  return (
    <form action={action} className="flex flex-col gap-4">
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <div>
        <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="name">
          Şablon adı
        </label>
        <input
          id="name"
          name="name"
          defaultValue={template?.name}
          placeholder="ör: Ders notu şablonu"
          required
          className="w-full rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
        />
      </div>

      <div>
        <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="type">
          Tip
        </label>
        <select
          id="type"
          name="type"
          defaultValue={template?.type ?? "entry"}
          disabled={Boolean(template)}
          className="w-full rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none disabled:opacity-50"
        >
          <option value="entry">Not</option>
          <option value="todo">Görev</option>
        </select>
      </div>

      <div>
        <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="title">
          Varsayılan başlık (opsiyonel)
        </label>
        <input
          id="title"
          name="title"
          defaultValue={template?.title}
          className="w-full rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
        />
      </div>

      <div>
        <label className="block text-sm text-gray-600 dark:text-white/60 mb-1">İçerik</label>
        <input type="hidden" name="content" value={content} />
        <RichEditor content={content} onChange={setContent} />
      </div>

      <button
        type="submit"
        className="self-start rounded-lg bg-gray-900 dark:bg-white/10 text-white px-6 py-2 text-sm font-medium hover:bg-gray-950 dark:hover:bg-white/20 transition"
      >
        Kaydet
      </button>
    </form>
  );
}
