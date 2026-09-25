export default function MotunFilters({
  actionHref,
  q,
  tag,
}: {
  actionHref: string;
  q?: string;
  tag?: string;
}) {
  const hasFilters = Boolean(q || tag);

  return (
    <form method="get" action={actionHref} className="flex flex-wrap gap-2 items-center">
      <input
        type="text"
        name="q"
        defaultValue={q ?? ""}
        placeholder="Ara... (tüm alt klasörlerde)"
        className="flex-1 min-w-[140px] rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
      />
      <input
        type="text"
        name="tag"
        defaultValue={tag ?? ""}
        placeholder="Etiket"
        className="w-28 rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
      />
      <button
        type="submit"
        className="rounded-lg bg-gray-900 dark:bg-white/10 text-white px-4 py-2 text-sm font-medium hover:bg-gray-950 dark:hover:bg-white/20 transition"
      >
        Filtrele
      </button>
      {hasFilters && (
        <a
          href={actionHref}
          className="text-sm text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
        >
          Temizle
        </a>
      )}
    </form>
  );
}
