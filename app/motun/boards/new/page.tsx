import BoardForm from "@/components/motun/board-form";
import { createBoard } from "../actions";

export default async function NewBoardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div>
      <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Yeni pano</h1>
      <BoardForm action={createBoard} error={error} />
    </div>
  );
}
