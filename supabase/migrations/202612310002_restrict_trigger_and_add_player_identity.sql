revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
alter table public.tc_profiles
  add column avatar smallint not null default 0 check (avatar between 0 and 7),
  add column handle text unique check (handle ~ '^[a-z0-9_]{3,20}$');
