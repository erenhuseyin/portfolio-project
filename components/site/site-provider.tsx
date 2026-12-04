"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { dict, type Dict, type Lang } from "@/lib/site/i18n";

type Theme = "light" | "dark";

type SiteContextValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Dict;
  theme: Theme;
  toggleTheme: () => void;
};

// Separate keys from Motun's "theme" so the two apps don't change each other.
export const THEME_KEY = "site-theme";
export const LANG_KEY = "site-lang";

const SiteContext = createContext<SiteContextValue | null>(null);

function store(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked (private mode etc.): the choice simply won't persist.
  }
}

export default function SiteProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [theme, setTheme] = useState<Theme>("light");

  // The inline script in the layout has already applied the saved theme/lang to <html>
  // before paint; sync React state with it here.
  useEffect(() => {
    const root = document.documentElement;
    setTheme(root.classList.contains("dark") ? "dark" : "light");
    setLangState(root.lang === "tr" ? "tr" : "en");
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.documentElement.lang = next;
    store(LANG_KEY, next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      store(THEME_KEY, next);
      return next;
    });
  }, []);

  return (
    <SiteContext.Provider value={{ lang, setLang, t: dict[lang], theme, toggleTheme }}>
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used within SiteProvider");
  return ctx;
}
