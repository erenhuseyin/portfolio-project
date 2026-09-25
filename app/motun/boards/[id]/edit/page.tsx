import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Board } from "@/lib/motun/types";
import BoardForm from "@/components/motun/board-form";
import DeleteButton from "@/components/motun/delete-button";
import { updateBoard, deleteBoard } from "../../actions";

export default async function EditBoardPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;

  const supabase = await createClient();
  const { data: board } = await supabase
    .from("boards")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .single();

  if (!board) notFound();

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Panoyu düzenle</h1>
        <DeleteButton action={deleteBoard.bind(null, id)} />
      </div>
      <BoardForm board={board as Board} action={updateBoard.bind(null, id)} error={error} />
    </div>
  );
}
