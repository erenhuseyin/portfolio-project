"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logout } from "@/app/motun/actions";
import ExportButton from "@/components/motun/export-button";
import ThemeToggle from "@/components/motun/theme-toggle";
import type { Board } from "@/lib/motun/types";

const TABS = [
  { href: "/motun", label: "Ana sayfa", icon: "⌂", exact: true },
  { href: "/motun/plans", label: "Planlar", icon: "☰" },
  { href: "/motun/calendar", label: "Takvim", icon: "▦" },
];

const MENU_LINKS = [
  { href: "/motun/templates", label: "Şablonlar" },
  { href: "/motun/trash", label: "Çöp Kutusu" },
];

/**
 * Phone navigation (< md): a bottom tab bar plus a "Menü" sheet holding the boards and
 * the less frequent links. The desktop top bar hides these below md.
 */
export default function MobileNav({ boards }: { boards: Board[] }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  const onBoard = pathname.startsWith("/motun/boards/");

  const tabClass = (active: boolean) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] transition ${
      active ? "text-gray-900 dark:text-white" : "text-gray-400 dark:text-white/40"
    }`;

  return (
    <>
      <nav
        className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 dark:border-white/10 bg-white/95 dark:bg-gray-900/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
        aria-label="Ana menü"
      >
        <div className="flex">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} className={tabClass(isActive(t.href, t.exact))}>
              <span aria-hidden className="text-lg leading-none">{t.icon}</span>
              {t.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("motun:open-command-palette"))}
            className={tabClass(false)}
          >
            <span aria-hidden className="text-lg leading-none">⌕</span>
            Ara
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            className={tabClass(menuOpen || onBoard || MENU_LINKS.some((l) => isActive(l.href)))}
          >
            <span aria-hidden className="text-lg leading-none">≡</span>
            Menü
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-50" onClick={() => setMenuOpen(false)}>
          <div className="absolute inset-0 bg-black/50" />
          <div
            role="dialog"
            aria-label="Menü"
            className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-white/10 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500 dark:text-white/50">Panolar</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Kapat"
                className="-m-2 p-2 text-gray-400 dark:text-white/30"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col">
              {boards.length === 0 && (
                <p className="py-2 text-sm text-gray-400 dark:text-white/30">Henüz pano yok.</p>
              )}
              {boards.map((b) => {
                const href = `/motun/boards/${b.id}`;
                return (
                  <Link
                    key={b.id}
                    href={href}
                    className={`rounded-lg px-3 py-3 text-base transition ${
                      isActive(href)
                        ? "bg-gray-100 dark:bg-white/10 text-gray-900 dark:text-white"
                        : "text-gray-700 dark:text-white/70"
                    }`}
                  >
                    {b.title}
                  </Link>
                );
              })}
              <Link href="/motun/boards/new" className="px-3 py-3 text-base text-gray-400 dark:text-white/40">
                + Yeni pano
              </Link>
            </div>

            <div className="my-3 border-t border-gray-200 dark:border-white/10" />

            <div className="flex flex-col text-base text-gray-700 dark:text-white/70">
              {MENU_LINKS.map((l) => (
                <Link key={l.href} href={l.href} className="px-3 py-3">
                  {l.label}
                </Link>
              ))}
              <div className="px-3 py-3">
                <ExportButton />
              </div>
              <div className="px-3 py-3">
                <ThemeToggle withLabel />
              </div>
              <form action={logout}>
                <button type="submit" className="w-full px-3 py-3 text-left text-red-500">
                  Çıkış
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
