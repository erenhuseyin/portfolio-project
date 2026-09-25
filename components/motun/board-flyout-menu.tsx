"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Board, Folder } from "@/lib/motun/types";

export function BoardMenuItem({ board, folders }: { board: Board; folders: Folder[] }) {
  const pathname = usePathname();
  const [hover, setHover] = useState(false);

  // Bir yere gidince (bu menüden ya da başka bir yoldan) açık kalan flyout'u kapat.
  useEffect(() => {
    setHover(false);
  }, [pathname]);

  const rootFolders = folders.filter((f) => f.parent_id === null);
  const active = pathname === `/motun/boards/${board.id}` || pathname.startsWith(`/motun/boards/${board.id}/`);

  return (
    <div className="relative" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <Link
        href={`/motun/boards/${board.id}`}
        onClick={() => setHover(false)}
        className={`inline-flex items-center transition ${
          active ? "text-gray-900 dark:text-white" : "hover:text-gray-900 dark:hover:text-white"
        }`}
      >
        {board.title}
      </Link>
      {hover && rootFolders.length > 0 && (
        <div className="absolute left-0 top-full pt-2 z-50">
          <FolderFlyoutLevel boardId={board.id} allFolders={folders} parentId={null} pathname={pathname} />
        </div>
      )}
    </div>
  );
}

function FolderFlyoutLevel({
  boardId,
  allFolders,
  parentId,
  pathname,
}: {
  boardId: string;
  allFolders: Folder[];
  parentId: string | null;
  pathname: string;
}) {
  const items = allFolders.filter((f) => f.parent_id === parentId).sort((a, b) => a.position - b.position);
  if (items.length === 0) return null;

  return (
    <div className="rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900 shadow-lg py-1 w-56">
      {items.map((f) => (
        <FolderRow key={f.id} boardId={boardId} folder={f} allFolders={allFolders} pathname={pathname} />
      ))}
    </div>
  );
}

function FolderRow({
  boardId,
  folder,
  allFolders,
  pathname,
}: {
  boardId: string;
  folder: Folder;
  allFolders: Folder[];
  pathname: string;
}) {
  const [hover, setHover] = useState(false);
  const hasChildren = allFolders.some((f) => f.parent_id === folder.id);
  const href = `/motun/boards/${boardId}/folders/${folder.id}`;
  const active = pathname === href;

  // Üst menü tamamen kapandığında (pathname değiştiğinde) bu satırın kendi
  // alt-flyout'u da kapanmalı — parent'ın hover state'i sıfırlanınca bu
  // bileşen unmount olur, ayrıca burada da tutuyoruz ki tıklanan satırın
  // kendisi anında kapansın.

  return (
    <div className="relative" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <Link
        href={href}
        onClick={() => setHover(false)}
        className={`flex items-center justify-between gap-2 px-3 py-2 text-sm transition ${
          active
            ? "bg-gray-50 dark:bg-white/10 text-gray-900 dark:text-white"
            : "text-gray-700 dark:text-white/70 hover:bg-gray-50 dark:hover:bg-white/5"
        }`}
      >
        <span className="min-w-0 truncate">{folder.title}</span>
        {hasChildren && <span className="text-gray-300 dark:text-white/20 text-xs shrink-0">▸</span>}
      </Link>
      {hover && hasChildren && (
        <div className="absolute left-full top-0 pl-1 z-50">
          <FolderFlyoutLevel boardId={boardId} allFolders={allFolders} parentId={folder.id} pathname={pathname} />
        </div>
      )}
    </div>
  );
}
