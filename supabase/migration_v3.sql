-- motun v3: çöp kutusu, todo klasörleri, alt görevler, tekrarlayan görevler,
-- şablonlar, not sürüm geçmişi, resim/dosya yükleme için storage bucket.
-- Supabase SQL editor'de tek seferlik çalıştır. Mevcut verileri SİLMEZ.

-- Çöp kutusu (soft delete)
alter table boards add column if not exists deleted_at timestamptz;
alter table folders add column if not exists deleted_at timestamptz;
alter table entries add column if not exists deleted_at timestamptz;
alter table todo_items add column if not exists deleted_at timestamptz;

create index if not exists boards_deleted_at_idx on boards (deleted_at);
create index if not exists folders_deleted_at_idx on folders (deleted_at);
create index if not exists entries_deleted_at_idx on entries (deleted_at);
create index if not exists todo_items_deleted_at_idx on todo_items (deleted_at);

-- Todo panolarına klasör desteği
alter table todo_items add column if not exists folder_id uuid references folders (id) on delete cascade;
create index if not exists todo_items_folder_id_idx on todo_items (folder_id);

-- Alt görevler
alter table todo_items add column if not exists parent_id uuid references todo_items (id) on delete cascade;
create index if not exists todo_items_parent_id_idx on todo_items (parent_id);

-- Tekrarlayan görevler
alter table todo_items add column if not exists recurrence text not null default 'none'
  check (recurrence in ('none', 'daily', 'weekly', 'monthly'));

-- Şablonlar
create table if not exists templates (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('entry', 'todo')),
  name text not null,
  title text not null default '',
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists templates_set_updated_at on templates;
create trigger templates_set_updated_at
  before update on templates
  for each row
  execute function set_updated_at();

alter table templates enable row level security;
drop policy if exists "authenticated can manage templates" on templates;
create policy "authenticated can manage templates" on templates
  for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Not sürüm geçmişi
create table if not exists entry_versions (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references entries (id) on delete cascade,
  title text not null,
  content text not null,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists entry_versions_entry_id_idx on entry_versions (entry_id, created_at desc);

alter table entry_versions enable row level security;
drop policy if exists "authenticated can manage entry_versions" on entry_versions;
create policy "authenticated can manage entry_versions" on entry_versions
  for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Resim/dosya yükleme için Storage bucket
insert into storage.buckets (id, name, public)
values ('motun-uploads', 'motun-uploads', true)
on conflict (id) do nothing;

drop policy if exists "authenticated can manage motun-uploads" on storage.objects;
create policy "authenticated can manage motun-uploads" on storage.objects
  for all
  using (bucket_id = 'motun-uploads' and auth.role() = 'authenticated')
  with check (bucket_id = 'motun-uploads' and auth.role() = 'authenticated');

drop policy if exists "public can read motun-uploads" on storage.objects;
create policy "public can read motun-uploads" on storage.objects
  for select
  using (bucket_id = 'motun-uploads');
