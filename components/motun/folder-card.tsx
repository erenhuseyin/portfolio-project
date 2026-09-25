import Link from "next/link";
import type { Folder } from "@/lib/motun/types";

export default function FolderCard({ boardId, folder }: { boardId: string; folder: Folder }) {
  return (
    <Link
      href={`/motun/boards/${boardId}/folders/${folder.id}`}
      className="flex items-center gap-2 rounded-xl border border-gray-200 dark:border-white/10 p-4 hover:border-gray-300 dark:hover:border-white/20 transition"
    >
      <span className="text-gray-400 dark:text-white/30">📁</span>
      <span className="font-medium text-gray-900 dark:text-white">{folder.title}</span>
    </Link>
  );
}
