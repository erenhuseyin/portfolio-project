-- motun v4: planlar (haftalık rutin + hafta/ay/yıl) ve takvim / özel günler.
-- Supabase SQL editor'de tek seferlik çalıştır. Mevcut verileri SİLMEZ.

-- === PLANLAR ===
create table if not exists plans (
  id uuid primary key default gen_random_uuid(),
  period_type text not null check (period_type in ('routine', 'week', 'month', 'year')),
  -- routine: null. week: o haftanın Pazartesi'si. month: ayın 1'i. year: 1 Ocak.
  period_start date,
  title text not null default '',
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Aktif kayıtlarda dönem başına tek plan; routine için tek kayıt.
create unique index if not exists plans_period_uniq
  on plans (period_type, period_start)
  where deleted_at is null and period_start is not null;
create unique index if not exists plans_routine_uniq
  on plans (period_type)
  where period_type = 'routine' and deleted_at is null;
create index if not exists plans_deleted_at_idx on plans (deleted_at);

create table if not exists plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references plans (id) on delete cascade,
  body text not null,
  -- haftalık / rutin planlarda: 0=Pazartesi .. 6=Pazar, null = "gün belirsiz"
  day_offset int check (day_offset between 0 and 6),
  -- ay / yıl planlarında: opsiyonel hedef tarih
  target_date date,
  done boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists plan_items_plan_id_idx on plan_items (plan_id);
create index if not exists plan_items_deleted_at_idx on plan_items (deleted_at);

-- === TAKVİM ===
create table if not exists calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_date date not null,
  kind text not null default 'ozel' check (kind in ('ozel', 'etkinlik', 'hatirlatma')),
  recurring_yearly boolean not null default false,
  note text not null default '',
  remind_days_before int not null default 3,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists calendar_events_date_idx on calendar_events (event_date);
create index if not exists calendar_events_deleted_at_idx on calendar_events (deleted_at);

-- === updated_at triggerları ===
drop trigger if exists plans_set_updated_at on plans;
create trigger plans_set_updated_at
  before update on plans
  for each row
  execute function set_updated_at();

drop trigger if exists plan_items_set_updated_at on plan_items;
create trigger plan_items_set_updated_at
  before update on plan_items
  for each row
  execute function set_updated_at();

drop trigger if exists calendar_events_set_updated_at on calendar_events;
create trigger calendar_events_set_updated_at
  before update on calendar_events
  for each row
  execute function set_updated_at();

-- === RLS ===
alter table plans enable row level security;
alter table plan_items enable row level security;
alter table calendar_events enable row level security;

drop policy if exists "authenticated can manage plans" on plans;
create policy "authenticated can manage plans" on plans
  for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "authenticated can manage plan_items" on plan_items;
create policy "authenticated can manage plan_items" on plan_items
  for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "authenticated can manage calendar_events" on calendar_events;
create policy "authenticated can manage calendar_events" on calendar_events
  for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
