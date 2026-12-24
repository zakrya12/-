-- Purchases must go through the authenticated Edge Function and the server-only wallet RPC.
revoke insert, update, delete on public.player_profile_cosmetics from authenticated;
grant select on public.player_profile_cosmetics to authenticated;
