-- Timed player identity purchases with server-authoritative coin debit.
alter table public.player_profile_cosmetics
  add column if not exists expires_at timestamptz;

alter table public.player_profile_cosmetics
  drop constraint if exists player_profile_cosmetics_price_check;
alter table public.player_profile_cosmetics
  add constraint player_profile_cosmetics_price_check
  check (price >= 0 and price <= 100000000);

create table if not exists public.player_store_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cosmetic_key text not null,
  category text not null check (category in ('frame','background','name_frame','player_id','name_color','name_glow')),
  duration_unit text not null check (duration_unit in ('hour','day','month')),
  duration_count integer not null check (duration_count between 1 and 720),
  coin_amount bigint not null check (coin_amount > 0),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.player_store_transactions enable row level security;
revoke all on public.player_store_transactions from anon;
grant select on public.player_store_transactions to authenticated;
drop policy if exists "store transactions belong to owner" on public.player_store_transactions;
create policy "store transactions belong to owner"
  on public.player_store_transactions
  for select to authenticated
  using ((select auth.uid()) = user_id);

create index if not exists player_store_transactions_user_date_idx
  on public.player_store_transactions(user_id, created_at desc);

create or replace function public.purchase_player_cosmetic(
  p_user_id uuid,
  p_cosmetic_key text,
  p_category text,
  p_duration_unit text,
  p_duration_count integer
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_balance bigint;
  v_cost bigint;
  v_duration interval;
  v_expires_at timestamptz;
begin
  if p_user_id is null then
    raise exception 'invalid_user';
  end if;
  if p_cosmetic_key is null or char_length(p_cosmetic_key) < 3 or char_length(p_cosmetic_key) > 100 then
    raise exception 'invalid_cosmetic';
  end if;
  if p_category is null or p_category not in ('frame','background','name_frame','player_id','name_color','name_glow') then
    raise exception 'invalid_category';
  end if;
  if p_duration_count is null or p_duration_count < 1 then
    raise exception 'invalid_duration';
  end if;

  if p_duration_unit = 'hour' then
    if p_duration_count > 720 then raise exception 'duration_too_long'; end if;
    v_cost := p_duration_count::bigint * 1000;
    v_duration := make_interval(hours => p_duration_count);
  elsif p_duration_unit = 'day' then
    if p_duration_count > 365 then raise exception 'duration_too_long'; end if;
    v_cost := p_duration_count::bigint * 50000;
    v_duration := make_interval(days => p_duration_count);
  elsif p_duration_unit = 'month' then
    if p_duration_count > 24 then raise exception 'duration_too_long'; end if;
    v_cost := p_duration_count::bigint * 200000;
    v_duration := make_interval(months => p_duration_count);
  else
    raise exception 'invalid_duration_unit';
  end if;

  select coin_balance
    into v_balance
    from public.player_profile_settings
   where user_id = p_user_id
   for update;

  if not found then
    raise exception 'profile_wallet_missing';
  end if;
  if coalesce(v_balance, 0) < v_cost then
    raise exception 'insufficient_coins';
  end if;

  update public.player_profile_settings
     set coin_balance = coin_balance - v_cost,
         updated_at = now()
   where user_id = p_user_id
   returning coin_balance into v_balance;

  insert into public.player_profile_cosmetics
    (user_id, cosmetic_key, category, price, acquired_at, expires_at)
  values
    (p_user_id, p_cosmetic_key, p_category, v_cost::integer, now(), now() + v_duration)
  on conflict (user_id, cosmetic_key) do update
    set category = excluded.category,
        price = excluded.price,
        acquired_at = now(),
        expires_at = greatest(coalesce(public.player_profile_cosmetics.expires_at, now()), now()) + v_duration
  returning expires_at into v_expires_at;

  insert into public.player_store_transactions
    (user_id, cosmetic_key, category, duration_unit, duration_count, coin_amount, expires_at)
  values
    (p_user_id, p_cosmetic_key, p_category, p_duration_unit, p_duration_count, v_cost, v_expires_at);

  return jsonb_build_object(
    'ok', true,
    'balance', v_balance,
    'price', v_cost,
    'expires_at', v_expires_at,
    'duration_unit', p_duration_unit,
    'duration_count', p_duration_count
  );
end;
$$;

revoke all on function public.purchase_player_cosmetic(uuid,text,text,text,integer) from public, anon, authenticated;
grant execute on function public.purchase_player_cosmetic(uuid,text,text,text,integer) to service_role;
