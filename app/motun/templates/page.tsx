import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Template } from "@/lib/motun/types";
import DeleteButton from "@/components/motun/delete-button";
import { deleteTemplate } from "./actions";

export default async function TemplatesPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("templates").select("*").order("name");
  const templates = (data ?? []) as Template[];

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Şablonlar</h1>
        <Link
          href="/motun/templates/new"
          className="text-sm rounded-full bg-gray-900 dark:bg-white/10 text-white px-4 py-1.5 hover:bg-gray-950 dark:hover:bg-white/20 transition"
        >
          + Yeni şablon
        </Link>
      </div>

      <div className="flex flex-col gap-3">
        {templates.map((t) => (
          <div
            key={t.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-white/10 p-4"
          >
            <div>
              <p className="font-medium text-gray-900 dark:text-white">{t.name}</p>
              <p className="text-xs text-gray-400 dark:text-white/30">
                {t.type === "entry" ? "Not şablonu" : "Görev şablonu"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href={`/motun/templates/${t.id}/edit`}
                className="text-sm text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
              >
                Düzenle
              </Link>
              <DeleteButton action={deleteTemplate.bind(null, t.id)} />
            </div>
          </div>
        ))}
        {templates.length === 0 && (
          <p className="text-sm text-gray-400 dark:text-white/30 text-center py-16">
            Henüz şablon yok. Sık kullandığın not/görev yapılarını şablon olarak kaydedebilirsin.
          </p>
        )}
      </div>
    </div>
  );
}
