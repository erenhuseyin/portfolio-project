-- motun: iç içe klasör (folder) desteği
-- Supabase SQL editor'de tek seferlik çalıştır. Mevcut verileri SİLMEZ, sadece ekler.

create table if not exists folders (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references boards (id) on delete cascade,
  parent_id uuid references folders (id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table entries add column if not exists folder_id uuid references folders (id) on delete cascade;

create index if not exists folders_board_id_idx on folders (board_id);
create index if not exists folders_parent_id_idx on folders (parent_id);
create index if not exists entries_folder_id_idx on entries (folder_id);

drop trigger if exists folders_set_updated_at on folders;
create trigger folders_set_updated_at
  before update on folders
  for each row
  execute function set_updated_at();

alter table folders enable row level security;

drop policy if exists "authenticated can manage folders" on folders;
create policy "authenticated can manage folders" on folders
  for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
