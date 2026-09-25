import { login } from "../actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <form
        action={login}
        className="w-full max-w-sm bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl p-8 shadow-sm"
      >
        <h1 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">motun</h1>
        <p className="text-sm text-gray-500 dark:text-white/50 mb-6">
          Devam etmek için giriş yap.
        </p>

        {error && <p className="mb-4 text-sm text-red-600 dark:text-red-400">{error}</p>}

        <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="email">
          E-posta
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          className="w-full mb-4 rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
        />

        <label className="block text-sm text-gray-600 dark:text-white/60 mb-1" htmlFor="password">
          Şifre
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          className="w-full mb-6 rounded-lg border border-gray-300 dark:border-white/10 bg-transparent px-3 py-2 text-sm outline-none focus:border-gray-500 dark:focus:border-white/30"
        />

        <button
          type="submit"
          className="w-full rounded-lg bg-gray-900 dark:bg-white/10 text-white py-2 text-sm font-medium hover:bg-gray-950 dark:hover:bg-white/20 transition"
        >
          Giriş yap
        </button>
      </form>
    </div>
  );
}
