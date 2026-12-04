-- Motun v6: indexes for the queries the app actually runs. Safe to re-run.
-- Run in Supabase Dashboard -> SQL Editor.

-- Board / folder listings: board_id + folder_id filter on live rows, newest first.
create index if not exists entries_board_folder_live_idx
  on entries (board_id, folder_id, pinned desc, updated_at desc)
  where deleted_at is null;

create index if not exists todo_items_board_folder_live_idx
  on todo_items (board_id, folder_id)
  where deleted_at is null;

-- Home page "upcoming tasks" and the calendar overlay (open tasks by due date).
create index if not exists todo_items_open_due_idx
  on todo_items (due_date)
  where deleted_at is null and done = false and due_date is not null;

-- Home page "recently edited notes".
create index if not exists entries_live_updated_idx
  on entries (updated_at desc)
  where deleted_at is null;

-- Plans: lookup by period, and items per plan in display order.
create index if not exists plans_period_live_idx
  on plans (period_type, period_start)
  where deleted_at is null;

create index if not exists plan_items_plan_position_live_idx
  on plan_items (plan_id, position)
  where deleted_at is null;

-- Search (ilike '%q%' in the search box and the ⌘K palette) can use trigram indexes.
create extension if not exists pg_trgm with schema extensions;

create index if not exists entries_title_trgm_idx on entries using gin (title gin_trgm_ops);
create index if not exists todo_items_title_trgm_idx on todo_items using gin (title gin_trgm_ops);
create index if not exists folders_title_trgm_idx on folders using gin (title gin_trgm_ops);
create index if not exists boards_title_trgm_idx on boards using gin (title gin_trgm_ops);
