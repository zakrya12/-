alter table public.player_profile_settings add column if not exists coin_balance bigint not null default 0 check (coin_balance >= 0);
alter table public.player_profile_settings add column if not exists stats_json jsonb not null default '{}'::jsonb;
grant insert on public.player_profile_achievements to authenticated;
drop policy if exists "achievement unlocks belong to owner" on public.player_profile_achievements;
create policy "achievement unlocks belong to owner" on public.player_profile_achievements
  for insert to authenticated with check ((select auth.uid()) = user_id);