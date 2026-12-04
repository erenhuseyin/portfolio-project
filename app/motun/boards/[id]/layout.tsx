import { getBoard, getBoardFolders } from "@/lib/motun/queries";
import FolderSidebar from "@/components/motun/folder-sidebar";

export default async function BoardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [board, folders] = await Promise.all([getBoard(id), getBoardFolders(id)]);

  if (!board) {
    return <>{children}</>;
  }

  return (
    <div className="flex flex-col md:flex-row gap-2 md:gap-6 md:items-start">
      <FolderSidebar boardId={id} folders={folders} />
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
