-- 16-BIT ARCADE. Tables, indexes and row level security.
-- Combat state is never stored here: it lives in the game server. Only results are written.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_-]{3,20}$'),
  avatar_url text,
  created_at timestamptz not null default now()
);
create unique index profiles_username_key on public.profiles (lower(username));

create table public.characters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 14),
  description text not null default '' check (char_length(description) <= 200),
  archetype text not null default 'player1' check (archetype in ('player1', 'shadow', 'titan', 'phoenix')),
  reference_image_url text,             -- path in the private "references" bucket
  portrait_url text,
  sprite_sheet_url text,
  has_custom_sheet boolean not null default false,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);
create index characters_owner_idx on public.characters (owner_id, created_at);
create index characters_public_idx on public.characters (created_at desc) where is_public;

create table public.character_costumes (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  costume_name text not null check (char_length(costume_name) between 1 and 24),
  costume_asset_url text,
  color_configuration jsonb not null default '{}'::jsonb check (jsonb_typeof(color_configuration) = 'object' and pg_column_size(color_configuration) < 8192),
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);
create index character_costumes_character_idx on public.character_costumes (character_id, sort_order);

create table public.character_animations (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  animation_type text not null,
  sprite_sheet_url text,
  frame_configuration jsonb not null default '{}'::jsonb,
  unique (character_id, animation_type)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  room_id text not null,
  player_one_id uuid references public.profiles (id) on delete set null,   -- null = guest
  player_two_id uuid references public.profiles (id) on delete set null,
  player_one_character text not null,
  player_two_character text not null,
  winner_id uuid references public.profiles (id) on delete set null,
  stage text,
  mode text not null default 'public' check (mode in ('public', 'private')),
  match_status text not null default 'in_progress' check (match_status in ('in_progress', 'completed', 'forfeit', 'abandoned')),
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index matches_player_one_idx on public.matches (player_one_id, created_at desc);
create index matches_player_two_idx on public.matches (player_two_id, created_at desc);
create index matches_winner_idx on public.matches (winner_id);

create table public.match_history (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  player_id uuid not null references public.profiles (id) on delete cascade,
  rounds_won smallint not null check (rounds_won between 0 and 3),
  match_result text not null check (match_result in ('win', 'loss', 'draw')),
  created_at timestamptz not null default now(),
  unique (match_id, player_id)
);
create index match_history_player_idx on public.match_history (player_id, created_at desc);

-- Every new account gets a profile. A taken or invalid name gets a suffix instead of failing the sign-up.
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare wanted text := left(regexp_replace(coalesce(new.raw_user_meta_data ->> 'username', ''), '[^A-Za-z0-9_-]', '', 'g'), 14);
begin
  if char_length(wanted) < 3 then wanted := 'PLAYER'; end if;
  if wanted = 'PLAYER' or exists (select 1 from public.profiles where lower(username) = lower(wanted)) then
    wanted := left(wanted, 13) || '-' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  insert into public.profiles (id, username) values (new.id, wanted);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Administrators carry {"role": "admin"} in app_metadata, which users cannot edit themselves.
create function public.is_admin() returns boolean language sql stable set search_path = '' as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
$$;

alter table public.profiles enable row level security;
alter table public.characters enable row level security;
alter table public.character_costumes enable row level security;
alter table public.character_animations enable row level security;
alter table public.matches enable row level security;
alter table public.match_history enable row level security;

create policy "profiles are visible" on public.profiles for select using (true);
create policy "own profile update" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "read own or public characters" on public.characters for select using (is_public or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "create own characters" on public.characters for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "owner or admin update" on public.characters for update to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin())) with check (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "owner or admin delete" on public.characters for delete to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()));

-- Costumes and animations follow the character they belong to.
create policy "read costumes" on public.character_costumes for select using (exists (select 1 from public.characters c where c.id = character_id));
create policy "write costumes" on public.character_costumes for all to authenticated
  using (exists (select 1 from public.characters c where c.id = character_id and (c.owner_id = (select auth.uid()) or (select public.is_admin()))))
  with check (exists (select 1 from public.characters c where c.id = character_id and (c.owner_id = (select auth.uid()) or (select public.is_admin()))));
create policy "read animations" on public.character_animations for select using (exists (select 1 from public.characters c where c.id = character_id));
create policy "write animations" on public.character_animations for all to authenticated
  using (exists (select 1 from public.characters c where c.id = character_id and (c.owner_id = (select auth.uid()) or (select public.is_admin()))))
  with check (exists (select 1 from public.characters c where c.id = character_id and (c.owner_id = (select auth.uid()) or (select public.is_admin()))));

-- Results are read-only for players. Only the game server (service role) writes them.
create policy "read own matches" on public.matches for select to authenticated using ((select auth.uid()) in (player_one_id, player_two_id) or (select public.is_admin()));
create policy "read own history" on public.match_history for select to authenticated using (player_id = (select auth.uid()) or (select public.is_admin()));

grant usage on schema public to anon, authenticated, service_role;
grant select on public.profiles, public.characters, public.character_costumes, public.character_animations to anon;
grant select, insert, update, delete on public.characters, public.character_costumes, public.character_animations to authenticated;
grant select on public.profiles, public.matches, public.match_history to authenticated;
grant update (username, avatar_url) on public.profiles to authenticated;
revoke insert, update, delete on public.matches, public.match_history from anon, authenticated;
grant all on all tables in schema public to service_role;
