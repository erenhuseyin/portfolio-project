export default function QuickAddTodo({ action }: { action: (formData: FormData) => void }) {
  return (
    <form action={action} className="flex gap-2">
      <input
        type="text"
        name="title"
        placeholder="Hızlı görev ekle, Enter'a bas..."
        required
        className="flex-1 rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
      />
      <button
        type="submit"
        className="rounded-lg bg-gray-900 dark:bg-white/10 text-white px-4 py-2 text-sm font-medium hover:bg-gray-950 dark:hover:bg-white/20 transition"
      >
        Ekle
      </button>
    </form>
  );
}
