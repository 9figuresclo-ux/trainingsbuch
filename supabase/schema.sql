-- Trainingsbuch – Datenbank für Konten, Sync und Freunde
-- In Supabase: SQL Editor → New query → alles einfügen → Run

-- Profile (Name + Freundescode)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default 'Athlet' check (char_length(display_name) between 1 and 40),
  friend_code text unique not null default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
  created_at timestamptz not null default now()
);

-- Komplette App-Daten eines Nutzers (für Sync zwischen Geräten)
create table if not exists public.user_state (
  user_id uuid primary key references auth.users on delete cascade default auth.uid(),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Freundschaften (immer in beide Richtungen angelegt)
create table if not exists public.friendships (
  user_id uuid not null references auth.users on delete cascade,
  friend_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

-- Feed: Trainings, Rekorde, Abzeichen
create table if not exists public.feed (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('workout', 'badge', 'pr')),
  payload jsonb not null check (pg_column_size(payload) < 4000)
);
create index if not exists feed_user_time on public.feed (user_id, created_at desc);

-- Wochenwerte für die Rangliste
create table if not exists public.weekly_stats (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  week date not null,
  sessions int not null default 0,
  volume numeric not null default 0,
  prs int not null default 0,
  cardio_min int not null default 0,
  streak int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, week)
);

-- KI-Nutzung pro Tag (nur die Edge Function schreibt hier)
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  count int not null default 0,
  primary key (user_id, day)
);

-- Hilfsfunktion: ist "other" mein Freund?
create or replace function public.is_friend(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships where user_id = auth.uid() and friend_id = other);
$$;

-- Freund per Code hinzufügen (legt beide Richtungen an)
create or replace function public.add_friend(code text) returns text
language plpgsql security definer set search_path = public as $$
declare target profiles;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;
  select * into target from profiles where friend_code = upper(trim(code));
  if target.id is null then raise exception 'Code nicht gefunden'; end if;
  if target.id = auth.uid() then raise exception 'Das ist dein eigener Code'; end if;
  insert into friendships (user_id, friend_id) values (auth.uid(), target.id), (target.id, auth.uid())
    on conflict do nothing;
  return target.display_name;
end; $$;

-- Freundschaft beenden (beide Richtungen)
create or replace function public.remove_friend(other uuid) returns void
language sql security definer set search_path = public as $$
  delete from friendships where (user_id = auth.uid() and friend_id = other) or (user_id = other and friend_id = auth.uid());
$$;

-- Profil automatisch beim Registrieren anlegen
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data->>'name'), 40), ''), 'Athlet'))
  on conflict do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Zugriffsregeln (Row Level Security): jeder sieht nur sich selbst und seine Freunde
alter table public.profiles enable row level security;
alter table public.user_state enable row level security;
alter table public.friendships enable row level security;
alter table public.feed enable row level security;
alter table public.weekly_stats enable row level security;
alter table public.ai_usage enable row level security;

drop policy if exists "profil lesen" on public.profiles;
create policy "profil lesen" on public.profiles for select to authenticated using (id = auth.uid() or public.is_friend(id));
drop policy if exists "profil ändern" on public.profiles;
create policy "profil ändern" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "eigene daten" on public.user_state;
create policy "eigene daten" on public.user_state for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "eigene freunde" on public.friendships;
create policy "eigene freunde" on public.friendships for select to authenticated using (user_id = auth.uid());

drop policy if exists "feed lesen" on public.feed;
create policy "feed lesen" on public.feed for select to authenticated using (user_id = auth.uid() or public.is_friend(user_id));
drop policy if exists "feed schreiben" on public.feed;
create policy "feed schreiben" on public.feed for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "feed löschen" on public.feed;
create policy "feed löschen" on public.feed for delete to authenticated using (user_id = auth.uid());

drop policy if exists "stats lesen" on public.weekly_stats;
create policy "stats lesen" on public.weekly_stats for select to authenticated using (user_id = auth.uid() or public.is_friend(user_id));
drop policy if exists "stats schreiben" on public.weekly_stats;
create policy "stats schreiben" on public.weekly_stats for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "stats ändern" on public.weekly_stats;
create policy "stats ändern" on public.weekly_stats for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- ai_usage: keine Policies → nur die Edge Function (Service Role) hat Zugriff

-- Tabellen-Rechte ausdrücklich vergeben (Supabase gibt neue Tabellen nicht mehr automatisch frei)
revoke all on public.profiles, public.user_state, public.friendships, public.feed, public.weekly_stats, public.ai_usage from anon, authenticated;
grant select, update (display_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.user_state to authenticated;
grant select on public.friendships to authenticated;
grant select, insert, delete on public.feed to authenticated;
grant select, insert, update on public.weekly_stats to authenticated;
revoke execute on function public.add_friend(text), public.remove_friend(uuid), public.is_friend(uuid) from public, anon;

grant execute on function public.add_friend(text) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.is_friend(uuid) to authenticated;
grant all on public.profiles, public.user_state, public.friendships, public.feed, public.weekly_stats, public.ai_usage to service_role;
