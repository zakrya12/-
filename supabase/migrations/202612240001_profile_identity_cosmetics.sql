-- Player identity and persistent profile cosmetics for Kingdom of Gems.
create table if not exists public.player_account_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  player_id text not null unique check (char_length(player_id) between 8 and 80),
  created_at timestamptz not null default now()
);

create table if not exists public.player_profile_cosmetics (
  user_id uuid not null references auth.users(id) on delete cascade,
  cosmetic_key text not null check (char_length(cosmetic_key) between 3 and 100),
  category text not null check (category in ('frame','background','name_frame','player_id','name_color','name_glow')),
  price integer not null default 0 check (price >= 0 and price <= 10000000),
  acquired_at timestamptz not null default now(),
  primary key (user_id, cosmetic_key)
);

create table if not exists public.player_profile_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  active_frame_key text,
  active_background_key text,
  active_name_frame_key text,
  active_name_color_key text,
  active_name_glow_key text,
  custom_player_id text unique,
  updated_at timestamptz not null default now()
);

create table if not exists public.player_profile_achievements (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_key text not null,
  title text not null,
  achieved_at timestamptz not null default now(),
  unique (user_id, achievement_key)
);

alter table public.player_account_links enable row level security;
alter table public.player_profile_cosmetics enable row level security;
alter table public.player_profile_settings enable row level security;
alter table public.player_profile_achievements enable row level security;

revoke all on public.player_account_links, public.player_profile_cosmetics, public.player_profile_settings, public.player_profile_achievements from anon;
grant select, insert, update on public.player_account_links to authenticated;
grant select, insert, delete on public.player_profile_cosmetics to authenticated;
grant select, insert, update on public.player_profile_settings to authenticated;
grant select on public.player_profile_achievements to authenticated;

drop policy if exists "account link belongs to owner" on public.player_account_links;
create policy "account link belongs to owner" on public.player_account_links
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "cosmetics belong to owner" on public.player_profile_cosmetics;
create policy "cosmetics belong to owner" on public.player_profile_cosmetics
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "profile settings belong to owner" on public.player_profile_settings;
create policy "profile settings belong to owner" on public.player_profile_settings
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "achievements belong to owner" on public.player_profile_achievements;
create policy "achievements belong to owner" on public.player_profile_achievements
  for select to authenticated
  using ((select auth.uid()) = user_id);

create index if not exists player_profile_cosmetics_user_category_idx
  on public.player_profile_cosmetics(user_id, category);
create index if not exists player_profile_achievements_user_date_idx
  on public.player_profile_achievements(user_id, achieved_at desc);
