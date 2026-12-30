begin;
create table public.tc_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 1 and 16)
);
create table public.tc_favorites (
  user_id uuid references auth.users(id) on delete cascade,
  game_id smallint check (game_id between 0 and 6),
  primary key (user_id, game_id)
);
alter table public.tc_profiles enable row level security;
alter table public.tc_favorites enable row level security;
revoke all on public.tc_profiles, public.tc_favorites from public, anon, authenticated;
grant select,insert,update on public.tc_profiles to authenticated;
grant select,insert,delete on public.tc_favorites to authenticated;
create policy own_profile on public.tc_profiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_favorites on public.tc_favorites for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
