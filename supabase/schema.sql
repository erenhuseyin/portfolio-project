-- motun schema (Panolar modeli)
-- Supabase SQL editor'de tek seferlik olarak çalıştır.
-- DİKKAT: bu script eski `entries` tablosunu (kategori tabanlı ilk sürüm) siler ve
-- yeniden oluşturur. Çalıştırmadan önce Table Editor'den entries tablosunda
-- kaybetmek istemediğin kayıt olmadığını kontrol et.

create extension if not exists "pgcrypto";

drop table if exists entries cascade;
drop table if exists todo_items cascade;
drop table if exists boards cascade;

create table boards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null check (type in ('not', 'todo')),
  description text not null default '',
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table entries (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references boards (id) on delete cascade,
  title text not null,
  content text not null default '',
  tags text[] not null default '{}',
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table todo_items (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references boards (id) on delete cascade,
  title text not null,
  description text not null default '',
  done boolean not null default false,
  priority text not null default 'orta' check (priority in ('dusuk', 'orta', 'yuksek')),
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index entries_board_id_idx on entries (board_id);
create index entries_tags_idx on entries using gin (tags);
create index todo_items_board_id_idx on todo_items (board_id);
create index todo_items_done_idx on todo_items (done);

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger boards_set_updated_at
  before update on boards
  for each row
  execute function set_updated_at();

create trigger entries_set_updated_at
  before update on entries
  for each row
  execute function set_updated_at();

create trigger todo_items_set_updated_at
  before update on todo_items
  for each row
  execute function set_updated_at();

alter table boards enable row level security;
alter table entries enable row level security;
alter table todo_items enable row level security;

create policy "authenticated can manage boards" on boards
  for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "authenticated can manage entries" on entries
  for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "authenticated can manage todo_items" on todo_items
  for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Admin kullanıcıyı Supabase Dashboard > Authentication > Users > Add user
-- kısmından email/şifre ile manuel oluştur. Kayıt formu yok, sadece login var.
