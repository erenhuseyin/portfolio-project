"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Folder } from "@/lib/motun/types";
import { moveEntry } from "@/app/motun/actions";
import { moveTodo } from "@/app/motun/todos/actions";
import { reorderFolder, moveFolderToRoot } from "@/app/motun/folders/actions";
import { ENTRY_DRAG_TYPE, FOLDER_DRAG_TYPE, TODO_DRAG_TYPE } from "@/lib/motun/dnd";
import { runAction } from "@/lib/motun/optimistic";

type FolderTreeNode = Folder & { children: FolderTreeNode[] };

function buildTree(folders: Folder[], parentId: string | null): FolderTreeNode[] {
  return folders
    .filter((f) => f.parent_id === parentId)
    .sort((a, b) => a.position - b.position)
    .map((f) => ({ ...f, children: buildTree(folders, f.id) }));
}

function collectAncestors(folders: Folder[], folderId: string | null): Set<string> {
  const ancestors = new Set<string>();
  let current = folderId ? folders.find((f) => f.id === folderId) : undefined;
  while (current) {
    ancestors.add(current.id);
    const parentId: string | null = current.parent_id;
    current = parentId ? folders.find((f) => f.id === parentId) : undefined;
  }
  return ancestors;
}

export default function FolderSidebar({ boardId, folders }: { boardId: string; folders: Folder[] }) {
  const pathname = usePathname();
  const rootHref = `/motun/boards/${boardId}`;
  const currentFolderId = pathname.match(/\/folders\/([^/]+)/)?.[1] ?? null;

  const [expanded, setExpanded] = useState<Set<string>>(() => collectAncestors(folders, currentFolderId));
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setExpanded((prev) => {
      const next = new Set(prev);
      collectAncestors(folders, currentFolderId).forEach((id) => next.add(id));
      return next;
    });
    setMobileOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFolderId]);

  // Not/görev ekleme ve düzenleme formlarında klasör zaten form içinden seçilebiliyor;
  // bu ekranlarda sidebar'a yer açmak yerine RichEditor'ın araç çubuğuna alan bırakıyoruz.
  if (/\/(entries|todos)\/(new|[^/]+\/edit)$/.test(pathname)) return null;

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // The actions revalidate the board themselves, so no router.refresh() (that used to
  // trigger a second full server render after every drop).
  function handleDrop(e: React.DragEvent, targetFolderId: string | null) {
    e.preventDefault();
    setDragOverId(null);

    const entryId = e.dataTransfer.getData(ENTRY_DRAG_TYPE);
    if (entryId) {
      runAction(() => moveEntry(boardId, entryId, targetFolderId));
      return;
    }

    const todoId = e.dataTransfer.getData(TODO_DRAG_TYPE);
    if (todoId) {
      runAction(() => moveTodo(boardId, todoId, targetFolderId));
      return;
    }

    const draggedFolderId = e.dataTransfer.getData(FOLDER_DRAG_TYPE);
    if (draggedFolderId) {
      runAction(() =>
        targetFolderId
          ? reorderFolder(boardId, draggedFolderId, targetFolderId)
          : moveFolderToRoot(boardId, draggedFolderId)
      );
    }
  }

  const tree = buildTree(folders, null);

  const nav = (
    <nav className="flex flex-col text-sm">
      <Link
        href={rootHref}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOverId("__root__");
        }}
        onDragLeave={() => setDragOverId(null)}
        onDrop={(e) => handleDrop(e, null)}
        className={`block rounded-lg px-2.5 py-2 mb-2 font-medium transition ${
          pathname === rootHref || dragOverId === "__root__"
            ? "bg-gray-100 dark:bg-white/10 text-gray-900 dark:text-white"
            : "text-gray-500 dark:text-white/50 hover:bg-gray-50 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white"
        }`}
      >
        Kök
      </Link>
      {tree.map((node, i) => (
        <div key={node.id} className={i > 0 ? "border-t border-gray-200 dark:border-white/10 mt-1 pt-1" : ""}>
          <FolderRow
            boardId={boardId}
            node={node}
            pathname={pathname}
            depth={0}
            expanded={expanded}
            onToggle={toggle}
            dragOverId={dragOverId}
            setDragOverId={setDragOverId}
            onDrop={handleDrop}
          />
        </div>
      ))}
    </nav>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="md:hidden mb-4 inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-white/10 px-3 py-1.5 text-sm text-gray-500 dark:text-white/50"
      >
        📁 Klasörler
      </button>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden" onClick={() => setMobileOpen(false)}>
          <div className="absolute inset-0 bg-black/50" />
          <div
            className="absolute left-0 top-0 bottom-0 w-72 max-w-[85vw] bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-white/10 p-4 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-gray-500 dark:text-white/50">Klasörler</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Kapat"
                className="-m-2 p-2 text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
              >
                ✕
              </button>
            </div>
            {nav}
          </div>
        </div>
      )}

      <aside className="hidden md:block w-60 shrink-0 border-r border-gray-200 dark:border-white/10 pr-3">
        <div className="sticky top-6">{nav}</div>
      </aside>
    </>
  );
}

function FolderRow({
  boardId,
  node,
  pathname,
  depth,
  expanded,
  onToggle,
  dragOverId,
  setDragOverId,
  onDrop,
}: {
  boardId: string;
  node: FolderTreeNode;
  pathname: string;
  depth: number;
  expanded: Set<string>;
  onToggle: (id: string) => void;
  dragOverId: string | null;
  setDragOverId: (id: string | null) => void;
  onDrop: (e: React.DragEvent, targetFolderId: string) => void;
}) {
  const href = `/motun/boards/${boardId}/folders/${node.id}`;
  const active = pathname === href;
  const hasChildren = node.children.length > 0;
  const isOpen = expanded.has(node.id);
  const marker = depth === 0 ? "•" : "—";
  const isDragOver = dragOverId === node.id;

  return (
    <div>
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(FOLDER_DRAG_TYPE, node.id);
          e.dataTransfer.effectAllowed = "move";
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOverId(node.id);
        }}
        onDragLeave={() => setDragOverId(null)}
        onDrop={(e) => onDrop(e, node.id)}
        className={`flex items-center rounded-lg pr-2 transition ${
          active || isDragOver
            ? "bg-gray-100 dark:bg-white/10 text-gray-900 dark:text-white"
            : "text-gray-500 dark:text-white/50 hover:bg-gray-50 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white"
        }`}
        style={{ paddingLeft: `${depth * 14}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => onToggle(node.id)}
            className="w-8 h-9 md:w-5 md:h-6 shrink-0 flex items-center justify-center text-[10px] text-gray-400 dark:text-white/30 hover:text-gray-700 dark:hover:text-white transition"
          >
            {isOpen ? "▾" : "▸"}
          </button>
        ) : (
          <span className="w-5 shrink-0" />
        )}
        <Link href={href} className="flex-1 min-w-0 flex items-center gap-1.5 py-2.5 md:py-1.5">
          <span className="text-gray-400 dark:text-white/30 text-xs shrink-0">{marker}</span>
          <span className="truncate">{node.title}</span>
        </Link>
      </div>
      {hasChildren && isOpen && (
        <div>
          {node.children.map((child) => (
            <FolderRow
              key={child.id}
              boardId={boardId}
              node={child}
              pathname={pathname}
              depth={depth + 1}
              expanded={expanded}
              onToggle={onToggle}
              dragOverId={dragOverId}
              setDragOverId={setDragOverId}
              onDrop={onDrop}
            />
          ))}
        </div>
      )}
    </div>
  );
}
