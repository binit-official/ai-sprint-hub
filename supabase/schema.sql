-- AI Sprint Hub — Supabase Live Sync Schema (Safe to run multiple times!)
-- Paste this into Supabase Dashboard -> SQL Editor -> Run

create table if not exists public.sprint_rooms (
  room_id text primary key,
  state jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

-- Safely enable Realtime only if not already added
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'sprint_rooms'
  ) then
    alter publication supabase_realtime add table public.sprint_rooms;
  end if;
end $$;

-- Row Level Security (private room_id shared only between Binit & Arman)
alter table public.sprint_rooms enable row level security;

drop policy if exists "Allow room read" on public.sprint_rooms;
drop policy if exists "Allow room insert" on public.sprint_rooms;
drop policy if exists "Allow room update" on public.sprint_rooms;

create policy "Allow room read" on public.sprint_rooms for select using (true);
create policy "Allow room insert" on public.sprint_rooms for insert with check (true);
create policy "Allow room update" on public.sprint_rooms for update using (true) with check (true);

-- Optional quick check:
-- select room_id, updated_at, updated_by from public.sprint_rooms;
