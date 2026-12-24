-- World Warriors: twelve fighters, player progress, fighter records, seasons, ranked ratings and a leaderboard.

alter table public.characters drop constraint characters_archetype_check;
update public.characters set archetype = 'kage' where archetype = 'shadow';
alter table public.characters add constraint characters_archetype_check check (archetype in
  ('player1', 'kage', 'titan', 'phoenix', 'frost', 'volt', 'ryuji', 'seraphina', 'zahara', 'draeven', 'marina', 'zero'));

alter table public.matches add column ranked boolean not null default false, add column time_of_day text;
alter table public.match_history add column archetype text, add column costume text, add column xp integer not null default 0, add column rating_change integer;

create table public.player_progress (
  player_id uuid primary key references public.profiles (id) on delete cascade,
  xp integer not null default 0 check (xp >= 0),
  wins integer not null default 0, losses integer not null default 0, draws integer not null default 0,
  streak integer not null default 0, best_streak integer not null default 0,
  updated_at timestamptz not null default now()
);
create table public.fighter_records (
  player_id uuid not null references public.profiles (id) on delete cascade,
  archetype text not null,
  wins integer not null default 0, losses integer not null default 0, draws integer not null default 0,
  primary key (player_id, archetype)
);
-- Items are named fighter:<id> or costume:<id>:<costume>.
create table public.player_unlocks (
  player_id uuid not null references public.profiles (id) on delete cascade,
  item text not null check (item ~ '^(fighter:[a-z0-9]+|costume:[a-z0-9]+:[a-z]+)$'),
  source text not null default 'level',
  created_at timestamptz not null default now(),
  primary key (player_id, item)
);
-- A season is a period with its own ranking. `event` describes a seasonal event for the game to show.
create table public.seasons (
  id text primary key check (id ~ '^[a-z0-9-]{2,32}$'),
  name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  event jsonb not null default '{}'::jsonb,
  check (ends_at is null or ends_at > starts_at)
);
insert into public.seasons (id, name, starts_at) values ('season-1', 'WORLD WARRIORS', '2026-12-01');
create table public.ratings (
  season_id text not null references public.seasons (id) on delete cascade,
  player_id uuid not null references public.profiles (id) on delete cascade,
  rating integer not null default 1000 check (rating >= 0),
  games integer not null default 0, wins integer not null default 0,
  primary key (season_id, player_id)
);
create index ratings_board_idx on public.ratings (season_id, rating desc);
create index ratings_player_idx on public.ratings (player_id);

create function public.current_season() returns text language sql stable set search_path = '' as $$
  select id from public.seasons where starts_at <= now() and (ends_at is null or ends_at > now()) order by starts_at desc limit 1
$$;

-- Stores a result and everything that follows from it in one step. Runs once per match: a second call does nothing.
-- p_winner is 0, 1 or -1. The arrays hold one entry per seat.
create function public.record_result(p_match uuid, p_status text, p_winner integer, p_rounds integer[], p_archetypes text[], p_costumes text[], p_xp integer[])
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  m public.matches; ids uuid[]; season text := public.current_season(); r integer[] := array[1000, 1000]; delta integer[] := array[null, null]::integer[]; i integer; res text; score numeric;
begin
  select * into m from public.matches where id = p_match and match_status = 'in_progress' for update;
  if not found then return false; end if;
  ids := array[m.player_one_id, m.player_two_id];
  update public.matches set match_status = p_status, winner_id = case when p_winner between 0 and 1 then ids[p_winner + 1] end, finished_at = now() where id = p_match;
  if p_status = 'abandoned' then return true; end if;

  if m.ranked and season is not null and ids[1] is not null and ids[2] is not null and ids[1] <> ids[2] then
    insert into public.ratings (season_id, player_id) select season, x from unnest(ids) x order by x on conflict do nothing;
    perform 1 from public.ratings where season_id = season and player_id = any (ids) order by player_id for update;
    for i in 1..2 loop r[i] := (select t.rating from public.ratings t where t.season_id = season and t.player_id = ids[i]); end loop;
    for i in 1..2 loop
      score := case when p_winner < 0 then 0.5 when p_winner = i - 1 then 1 else 0 end;
      delta[i] := round(32 * (score - 1 / (1 + power(10::numeric, (r[3 - i] - r[i]) / 400.0))));
      update public.ratings set rating = greatest(0, rating + delta[i]), games = games + 1, wins = wins + (p_winner = i - 1)::integer where season_id = season and player_id = ids[i];
    end loop;
  end if;

  for i in 1..2 loop
    continue when ids[i] is null or (i = 2 and ids[1] = ids[2]);
    res := case when p_winner < 0 then 'draw' when p_winner = i - 1 then 'win' else 'loss' end;
    insert into public.match_history (match_id, player_id, rounds_won, match_result, archetype, costume, xp, rating_change) values (p_match, ids[i], p_rounds[i], res, p_archetypes[i], p_costumes[i], p_xp[i], delta[i]);
    insert into public.player_progress as p (player_id, xp, wins, losses, draws, streak, best_streak)
      values (ids[i], p_xp[i], (res = 'win')::integer, (res = 'loss')::integer, (res = 'draw')::integer, (res = 'win')::integer, (res = 'win')::integer)
      on conflict (player_id) do update set xp = p.xp + excluded.xp, wins = p.wins + excluded.wins, losses = p.losses + excluded.losses, draws = p.draws + excluded.draws,
        streak = case when res = 'win' then p.streak + 1 else 0 end, best_streak = greatest(p.best_streak, case when res = 'win' then p.streak + 1 else 0 end), updated_at = now();
    insert into public.fighter_records as f (player_id, archetype, wins, losses, draws) values (ids[i], p_archetypes[i], (res = 'win')::integer, (res = 'loss')::integer, (res = 'draw')::integer)
      on conflict (player_id, archetype) do update set wins = f.wins + excluded.wins, losses = f.losses + excluded.losses, draws = f.draws + excluded.draws;
  end loop;
  return true;
end $$;
revoke execute on function public.record_result(uuid, text, integer, integer[], text[], text[], integer[]) from public, anon, authenticated;
grant execute on function public.record_result(uuid, text, integer, integer[], text[], text[], integer[]) to service_role;

-- Names, ratings and wins only. No ids, so the board cannot be used to look people up.
create function public.leaderboard(p_season text default null, p_limit integer default 50)
returns table (place bigint, username text, rating integer, games integer, wins integer) language sql stable security definer set search_path = '' as $$
  select row_number() over (order by r.rating desc, r.wins desc, p.username), p.username, r.rating, r.games, r.wins
  from public.ratings r join public.profiles p on p.id = r.player_id
  where r.season_id = coalesce(p_season, public.current_season()) and r.games > 0
  order by r.rating desc, r.wins desc, p.username limit least(greatest(p_limit, 1), 100)
$$;
revoke execute on function public.leaderboard(text, integer) from public;
grant execute on function public.leaderboard(text, integer), public.current_season() to anon, authenticated, service_role;

alter table public.player_progress enable row level security;
alter table public.fighter_records enable row level security;
alter table public.player_unlocks enable row level security;
alter table public.seasons enable row level security;
alter table public.ratings enable row level security;
create policy "read own progress" on public.player_progress for select to authenticated using (player_id = (select auth.uid()) or (select public.is_admin()));
create policy "read own fighter records" on public.fighter_records for select to authenticated using (player_id = (select auth.uid()) or (select public.is_admin()));
create policy "read own unlocks" on public.player_unlocks for select to authenticated using (player_id = (select auth.uid()) or (select public.is_admin()));
create policy "read own rating" on public.ratings for select to authenticated using (player_id = (select auth.uid()) or (select public.is_admin()));
create policy "seasons are visible" on public.seasons for select using (true);
grant select on public.seasons to anon, authenticated;
grant select on public.player_progress, public.fighter_records, public.player_unlocks, public.ratings to authenticated;
revoke insert, update, delete on public.player_progress, public.fighter_records, public.player_unlocks, public.seasons, public.ratings from anon, authenticated;
grant all on public.player_progress, public.fighter_records, public.player_unlocks, public.seasons, public.ratings to service_role;
