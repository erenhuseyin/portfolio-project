export async function collectFolderDescendantIds(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  boardId: string,
  folderId: string
): Promise<string[]> {
  const { data } = await supabase
    .from("folders")
    .select("id, parent_id")
    .eq("board_id", boardId)
    .is("deleted_at", null);

  const rows = (data ?? []) as { id: string; parent_id: string | null }[];
  const ids = [folderId];
  let frontier = [folderId];
  while (frontier.length > 0) {
    const children = rows.filter((r) => r.parent_id && frontier.includes(r.parent_id)).map((r) => r.id);
    ids.push(...children);
    frontier = children;
  }
  return ids;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function softDeleteFolderTree(supabase: any, boardId: string, folderId: string) {
  const folderIds = await collectFolderDescendantIds(supabase, boardId, folderId);
  const now = new Date().toISOString();

  await supabase.from("folders").update({ deleted_at: now }).in("id", folderIds);
  await supabase.from("entries").update({ deleted_at: now }).in("folder_id", folderIds);
  await supabase.from("todo_items").update({ deleted_at: now }).in("folder_id", folderIds);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function softDeleteBoardContents(supabase: any, boardId: string) {
  const now = new Date().toISOString();
  await supabase.from("folders").update({ deleted_at: now }).eq("board_id", boardId);
  await supabase.from("entries").update({ deleted_at: now }).eq("board_id", boardId);
  await supabase.from("todo_items").update({ deleted_at: now }).eq("board_id", boardId);
}

async function collectFolderTreeIds(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  folderId: string
): Promise<string[]> {
  const { data } = await supabase.from("folders").select("id, parent_id");

  const rows = (data ?? []) as { id: string; parent_id: string | null }[];
  const ids = [folderId];
  let frontier = [folderId];
  while (frontier.length > 0) {
    const children = rows.filter((r) => r.parent_id && frontier.includes(r.parent_id)).map((r) => r.id);
    ids.push(...children);
    frontier = children;
  }
  return ids;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function restoreFolderTree(supabase: any, folderId: string) {
  const folderIds = await collectFolderTreeIds(supabase, folderId);

  await supabase.from("folders").update({ deleted_at: null }).in("id", folderIds);
  await supabase.from("entries").update({ deleted_at: null }).in("folder_id", folderIds);
  await supabase.from("todo_items").update({ deleted_at: null }).in("folder_id", folderIds);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function restoreBoardContents(supabase: any, boardId: string) {
  await supabase.from("folders").update({ deleted_at: null }).eq("board_id", boardId);
  await supabase.from("entries").update({ deleted_at: null }).eq("board_id", boardId);
  await supabase.from("todo_items").update({ deleted_at: null }).eq("board_id", boardId);
}
