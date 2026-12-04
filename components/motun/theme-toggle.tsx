"use client";

import { useTheme } from "@/context/theme-context";

/** Inline theme toggle for the Motun top bar / mobile menu (replaces the floating button). */
export default function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const label = theme === "light" ? "Koyu tema" : "Açık tema";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      className="inline-flex items-center gap-2 transition hover:text-gray-900 dark:hover:text-white"
    >
      <span aria-hidden>{theme === "light" ? "☾" : "☀"}</span>
      {withLabel && <span>{label}</span>}
    </button>
  );
}
