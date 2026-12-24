-- Store mutual friend relationships between public player IDs.
create table if not exists public.kingdom_player_friends (
  player_id text not null references public.kingdom_leaderboard(player_id) on delete cascade,
  friend_player_id text not null references public.kingdom_leaderboard(player_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (player_id, friend_player_id),
  constraint kingdom_player_friends_not_self check (player_id <> friend_player_id)
);
create index if not exists kingdom_player_friends_friend_idx
  on public.kingdom_player_friends(friend_player_id);
alter table public.kingdom_player_friends enable row level security;
revoke all on public.kingdom_player_friends from anon, authenticated;
grant all on public.kingdom_player_friends to service_role;
