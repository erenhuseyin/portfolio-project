"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Board, Folder } from "@/lib/motun/types";

/**
 * Board link with a folder flyout. Opens on hover for mice; the ▾ button toggles it for
 * touch screens (tablets get the desktop bar), and a tap outside closes it.
 */
export function BoardMenuItem({ board, folders }: { board: Board; folders: Folder[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Bir yere gidince (bu menüden ya da başka bir yoldan) açık kalan flyout'u kapat.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const rootFolders = folders.filter((f) => f.parent_id === null);
  const active = pathname === `/motun/boards/${board.id}` || pathname.startsWith(`/motun/boards/${board.id}/`);

  return (
    <div
      ref={ref}
      className="relative flex items-center"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
    >
      <Link
        href={`/motun/boards/${board.id}`}
        onClick={() => setOpen(false)}
        className={`inline-flex items-center transition ${
          active ? "text-gray-900 dark:text-white" : "hover:text-gray-900 dark:hover:text-white"
        }`}
      >
        {board.title}
      </Link>
      {rootFolders.length > 0 && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={`${board.title} klasörleri`}
          aria-expanded={open}
          className="ml-0.5 px-1 py-1 text-[10px] text-gray-400 dark:text-white/30 [@media(hover:hover)]:hidden"
        >
          ▾
        </button>
      )}
      {open && rootFolders.length > 0 && (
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
  const [open, setOpen] = useState(false);
  const hasChildren = allFolders.some((f) => f.parent_id === folder.id);
  const href = `/motun/boards/${boardId}/folders/${folder.id}`;
  const active = pathname === href;

  return (
    <div
      className="relative"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
    >
      <div
        className={`flex items-center text-sm transition ${
          active
            ? "bg-gray-50 dark:bg-white/10 text-gray-900 dark:text-white"
            : "text-gray-700 dark:text-white/70 hover:bg-gray-50 dark:hover:bg-white/5"
        }`}
      >
        <Link href={href} className="min-w-0 flex-1 truncate px-3 py-2">
          {folder.title}
        </Link>
        {hasChildren && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={`${folder.title} alt klasörleri`}
            aria-expanded={open}
            className="shrink-0 px-3 py-2 text-xs text-gray-300 dark:text-white/20"
          >
            ▸
          </button>
        )}
      </div>
      {open && hasChildren && (
        <div className="absolute left-full top-0 pl-1 z-50">
          <FolderFlyoutLevel boardId={boardId} allFolders={allFolders} parentId={folder.id} pathname={pathname} />
        </div>
      )}
    </div>
  );
}
