"use client";

import { FiMoon, FiSun } from "react-icons/fi";
import { LANGS } from "@/lib/site/i18n";
import { useSite } from "./site-provider";

export default function Topbar() {
  const { lang, setLang, t, theme, toggleTheme } = useSite();

  return (
    <header className="sticky top-0 z-50 border-b border-bp-line bg-bp-bg/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-site items-center justify-between px-5 sm:px-8">
        <a href="/" className="font-semibold tracking-tight text-bp-fg">
          Hüseyin Eren
        </a>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label={t.topbar.language}
            className="flex items-center rounded-md border border-bp-line bg-bp-surface p-0.5 font-plex-mono text-xs"
          >
            {LANGS.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                aria-pressed={lang === code}
                className={`tap tap-sq rounded px-2 py-1 uppercase transition-colors ${
                  lang === code ? "bg-bp-fg text-bp-bg" : "text-bp-muted hover:text-bp-fg"
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? t.topbar.toLight : t.topbar.toDark}
            title={theme === "dark" ? t.topbar.toLight : t.topbar.toDark}
            className="tap-sq grid h-8 w-8 place-items-center rounded-md border border-bp-line bg-bp-surface text-bp-muted transition-colors hover:text-bp-fg"
          >
            {theme === "dark" ? <FiSun size={15} /> : <FiMoon size={15} />}
          </button>
        </div>
      </div>
    </header>
  );
}
