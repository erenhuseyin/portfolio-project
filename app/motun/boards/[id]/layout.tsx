import { createClient } from "@/lib/supabase/server";
import { getBoard } from "@/lib/motun/queries";
import type { Folder } from "@/lib/motun/types";
import FolderSidebar from "@/components/motun/folder-sidebar";

export default async function BoardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const [board, { data: folders }] = await Promise.all([
    getBoard(id),
    supabase.from("folders").select("*").eq("board_id", id).is("deleted_at", null),
  ]);

  if (!board) {
    return <>{children}</>;
  }

  return (
    <div className="flex flex-col md:flex-row gap-2 md:gap-6 md:items-start">
      <FolderSidebar boardId={id} folders={(folders ?? []) as Folder[]} />
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
