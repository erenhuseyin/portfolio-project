export default function PageLoading() {
  return (
    <div className="flex items-center justify-center gap-2 py-24 text-gray-400 dark:text-white/30">
      <span
        aria-hidden
        className="h-6 w-6 animate-spin rounded-full border-2 border-current border-t-transparent"
      />
      <span className="sr-only">Yükleniyor…</span>
    </div>
  );
}
