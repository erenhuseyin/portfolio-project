-- Motun v5: restrict every table to the owner account.
--
-- Before: policies only checked auth.role() = 'authenticated', so ANY signed-in user had
-- full read/write access. If sign-ups were ever enabled, anyone could create an account
-- with the public anon key and read or wipe all data.
--
-- HOW TO RUN (Supabase Dashboard -> SQL Editor):
--   1. Replace YOUR_EMAIL_HERE below with the email of your Motun login.
--   2. Run the whole file. It aborts (changing nothing) if that email isn't found,
--      so you can't lock yourself out by mistake.

begin;

create table if not exists public.motun_owner (
  user_id uuid primary key references auth.users (id) on delete cascade
);
-- RLS on with no policies: not readable or writable through the API at all.
alter table public.motun_owner enable row level security;

insert into public.motun_owner (user_id)
select id from auth.users where email = 'YOUR_EMAIL_HERE'
on conflict (user_id) do nothing;

do $$
begin
  if not exists (select 1 from public.motun_owner) then
    raise exception 'motun_owner is empty: set YOUR_EMAIL_HERE to your login email and re-run.';
  end if;
end $$;

-- security definer so policies can read motun_owner even though the API can't.
create or replace function public.motun_is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.motun_owner where user_id = auth.uid());
$$;

revoke all on function public.motun_is_owner() from public;
grant execute on function public.motun_is_owner() to authenticated;

-- Replace the "any authenticated user" policies. (select ...) lets Postgres evaluate the
-- check once per query instead of once per row.
do $$
declare
  t text;
begin
  foreach t in array array[
    'boards', 'entries', 'todo_items', 'folders', 'templates',
    'entry_versions', 'plans', 'plan_items', 'calendar_events'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', 'authenticated can manage ' || t, t);
    execute format('drop policy if exists %I on public.%I', 'owner can manage ' || t, t);
    execute format(
      'create policy %I on public.%I for all to authenticated
         using ((select public.motun_is_owner()))
         with check ((select public.motun_is_owner()))',
      'owner can manage ' || t, t
    );
  end loop;
end $$;

-- Uploads: only the owner may write/delete. Public read stays as before (images embedded in
-- notes are served by URL); drop "public can read motun-uploads" too if you prefer private
-- images, but then the app would need signed URLs.
drop policy if exists "authenticated can manage motun-uploads" on storage.objects;
drop policy if exists "owner can manage motun-uploads" on storage.objects;
create policy "owner can manage motun-uploads" on storage.objects
  for all to authenticated
  using (bucket_id = 'motun-uploads' and (select public.motun_is_owner()))
  with check (bucket_id = 'motun-uploads' and (select public.motun_is_owner()));

commit;
