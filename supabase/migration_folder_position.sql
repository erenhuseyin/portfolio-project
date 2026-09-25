-- motun: klasörler için manuel sıralama alanı
-- Supabase SQL editor'de tek seferlik çalıştır. Mevcut verileri SİLMEZ.

alter table folders add column if not exists position integer not null default 0;
create index if not exists folders_position_idx on folders (parent_id, position);
