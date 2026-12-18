-- Earlier watches of a show the user started again (rewatch). Restarting unchecks the show's episodes, which
-- `library_items` records as removed; their watches move here so a new phone or a reinstall gets them back.
-- A row never changes once written. Removing the show deletes its rows.

create table public.past_watches (
  user_id uuid not null references auth.users (id) on delete cascade,
  episode_id integer not null,
  show_id integer not null,
  watched_at timestamptz not null,
  minutes integer not null default 0 check (minutes between 0 and 100000),
  reaction text check (char_length(reaction) <= 100),
  platform text check (char_length(platform) <= 20),
  company text check (char_length(company) <= 20),
  favorite_character text check (char_length(favorite_character) <= 100),
  restarted_at timestamptz not null,
  synced_at timestamptz not null default now(), -- when the server got it; phones fetch what arrived since
  primary key (user_id, episode_id, watched_at)
);

create index past_watches_changes on public.past_watches (user_id, synced_at);
create index past_watches_show on public.past_watches (user_id, show_id);

alter table public.past_watches enable row level security;

create policy "Users read their own past watches" on public.past_watches
  for select using ((select auth.uid()) = user_id);
create policy "Users add their own past watches" on public.past_watches
  for insert with check ((select auth.uid()) = user_id);
create policy "Users delete their own past watches" on public.past_watches
  for delete using ((select auth.uid()) = user_id);
