"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/motun/actions";
import ExportButton from "@/components/motun/export-button";
import ThemeToggle from "@/components/motun/theme-toggle";
import { BoardMenuItem } from "@/components/motun/board-flyout-menu";
import type { Board, Folder } from "@/lib/motun/types";

const NAV_LINKS = [
  { href: "/motun/plans", label: "Planlar" },
  { href: "/motun/calendar", label: "Takvim" },
  { href: "/motun/templates", label: "Şablonlar" },
  { href: "/motun/trash", label: "Çöp Kutusu" },
];

export default function MotunTopbar({
  email,
  boards,
  foldersByBoard,
}: {
  email: string;
  boards: Board[];
  foldersByBoard: Record<string, Folder[]>;
}) {
  const pathname = usePathname();

  return (
    <header className="border-b border-gray-200 dark:border-white/10">
      <div className="max-w-5xl mx-auto px-4 py-3 md:py-4 grid grid-cols-[auto_1fr_auto] items-center gap-4">
        <div className="flex items-center justify-start">
          <Link href="/motun" className="text-lg font-semibold text-gray-900 dark:text-white">
            motun
          </Link>
        </div>
        {/* Below md the bottom tab bar (MobileNav) takes over; wrap instead of overflowing on tablets. */}
        <nav className="hidden md:flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-gray-500 dark:text-white/50">
          {boards.map((board) => (
            <BoardMenuItem key={board.id} board={board} folders={foldersByBoard[board.id] ?? []} />
          ))}
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`inline-flex items-center transition ${
                pathname.startsWith(link.href)
                  ? "text-gray-900 dark:text-white"
                  : "hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <ExportButton />
        </nav>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("motun:open-command-palette"))}
            className="hidden md:flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-white/10 px-2.5 py-1 text-xs text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white hover:border-gray-300 dark:hover:border-white/20 transition"
          >
            <span>Ara</span>
            <kbd className="rounded border border-gray-200 dark:border-white/10 px-1 font-sans">⌘K</kbd>
          </button>
          <span className="hidden md:inline-flex text-sm text-gray-500 dark:text-white/50">
            <ThemeToggle />
          </span>
          <form action={logout} className="hidden md:block">
            <button
              type="submit"
              className="text-sm text-gray-500 dark:text-white/50 hover:text-gray-800 dark:hover:text-white transition"
            >
              Çıkış
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
