-- Run this in Supabase SQL Editor. Keep the service-role key on the server only.
create table if not exists public.player_scores (
  user_id uuid primary key references auth.users(id) on delete cascade,
  best_level integer not null default 1 check (best_level between 1 and 100),
  total_score bigint not null default 0 check (total_score between 0 and 1000000000),
  updated_at timestamptz not null default now()
);
create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'لاعب الجواهر' check (char_length(display_name) between 2 and 24),
  avatar_url text,
  updated_at timestamptz not null default now()
);
alter table public.player_scores enable row level security;
alter table public.player_profiles enable row level security;
revoke all on public.player_scores from anon, authenticated;
revoke all on public.player_profiles from anon, authenticated;
grant select on public.player_scores to service_role;
grant select, insert, update on public.player_profiles to service_role;
drop view if exists public.leaderboard_public;
create view public.leaderboard_public as
select coalesce(p.display_name, 'لاعب الجواهر') as display_name,
       p.avatar_url, s.best_level, s.total_score
from public.player_scores s left join public.player_profiles p on p.user_id = s.user_id;
revoke all on public.leaderboard_public from anon, authenticated;
grant select on public.leaderboard_public to service_role;

-- Preserve the highest level and score when a player submits another result.
create or replace function public.save_player_score(p_user_id uuid, p_level integer, p_score bigint)
returns public.player_scores
language plpgsql
security definer
set search_path = public
as $$
declare saved public.player_scores;
begin
  if p_level < 1 or p_level > 100 or p_score < 0 or p_score > 1000000000 then
    raise exception 'invalid score';
  end if;
  insert into public.player_scores(user_id, best_level, total_score, updated_at)
  values (p_user_id, p_level, p_score, now())
  on conflict (user_id) do update set
    best_level = greatest(player_scores.best_level, excluded.best_level),
    total_score = greatest(player_scores.total_score, excluded.total_score),
    updated_at = now()
  returning * into saved;
  return saved;
end;
$$;
revoke all on function public.save_player_score(uuid, integer, bigint) from public, anon, authenticated;
grant execute on function public.save_player_score(uuid, integer, bigint) to service_role;
