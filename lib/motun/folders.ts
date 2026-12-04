import type { Folder } from "@/lib/motun/types";

export function buildFolderOptions(folders: Folder[]): { id: string; label: string }[] {
  const byParent = new Map<string | null, Folder[]>();
  for (const f of folders) {
    const list = byParent.get(f.parent_id) ?? [];
    list.push(f);
    byParent.set(f.parent_id, list);
  }
  for (const list of Array.from(byParent.values())) {
    list.sort((a, b) => a.title.localeCompare(b.title));
  }

  const options: { id: string; label: string }[] = [];
  function walk(parentId: string | null, depth: number) {
    for (const f of byParent.get(parentId) ?? []) {
      options.push({ id: f.id, label: `${"—".repeat(depth)}${depth ? " " : ""}${f.title}` });
      walk(f.id, depth + 1);
    }
  }
  walk(null, 0);
  return options;
}

/** The folder itself plus every folder nested under it (for "can't move into itself" checks). */
export function folderSubtreeIds(folders: { id: string; parent_id: string | null }[], rootId: string): Set<string> {
  const ids = new Set<string>([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const f of folders) {
      if (f.parent_id && ids.has(f.parent_id) && !ids.has(f.id)) {
        ids.add(f.id);
        grew = true;
      }
    }
  }
  return ids;
}

/**
 * Klasör breadcrumb'ını, o panonun tüm klasörlerini içeren bir listeden
 * bellekte hesaplar. Eskiden her ata için ayrı bir Supabase turu atan
 * `getFolderPath` N+1 döngüsünün yerini alır.
 */
export function folderPathFromList(
  folders: { id: string; title: string; parent_id: string | null }[],
  folderId: string
): { id: string; title: string }[] {
  const byId = new Map(folders.map((f) => [f.id, f]));
  const path: { id: string; title: string }[] = [];
  const seen = new Set<string>();
  let current: string | null = folderId;

  while (current && !seen.has(current)) {
    seen.add(current);
    const row = byId.get(current);
    if (!row) break;
    path.unshift({ id: row.id, title: row.title });
    current = row.parent_id;
  }

  return path;
}
