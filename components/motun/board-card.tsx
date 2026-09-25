import Link from "next/link";
import type { Board } from "@/lib/motun/types";
import { togglePinnedBoard } from "@/app/motun/boards/actions";
import PinButton from "@/components/motun/pin-button";

export default function BoardCard({ board, count }: { board: Board; count: number }) {
  return (
    <div className="relative rounded-xl border border-gray-200 dark:border-white/10 p-4 hover:border-gray-300 dark:hover:border-white/20 transition">
      <Link href={`/motun/boards/${board.id}`} className="absolute inset-0" aria-label={board.title} />

      <div className="relative flex items-start justify-between gap-3 pointer-events-none">
        <span className="font-medium text-gray-900 dark:text-white">{board.title}</span>
        <div className="pointer-events-auto">
          <PinButton
            pinned={board.pinned}
            action={async () => {
              "use server";
              await togglePinnedBoard(board.id, !board.pinned);
            }}
          />
        </div>
      </div>

      {board.description && (
        <p className="relative mt-1 text-sm text-gray-500 dark:text-white/40 line-clamp-2 pointer-events-none">
          {board.description}
        </p>
      )}

      <div className="relative mt-3 flex flex-wrap items-center gap-2 text-xs pointer-events-none">
        <span className="text-gray-400 dark:text-white/30">{count} kayıt</span>
      </div>
    </div>
  );
}
