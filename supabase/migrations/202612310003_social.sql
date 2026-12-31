create schema tc_private;
revoke all on schema tc_private from public,anon,authenticated;
grant usage on schema tc_private to authenticated;
create table tc_private.links(
 id bigint generated always as identity primary key,
 sender uuid not null references auth.users on delete cascade,
 recipient uuid not null references auth.users on delete cascade,
 accepted boolean not null default false,
 created timestamptz not null default now(),
 check(sender<>recipient)
);
create unique index tc_pair on tc_private.links(least(sender,recipient),greatest(sender,recipient));
create index tc_sent on tc_private.links(sender,created);
create index tc_received on tc_private.links(recipient);
create table tc_private.activity(
 uid uuid primary key references auth.users on delete cascade,
 seen timestamptz not null default now(),
 game boolean not null default false
);
create table tc_private.messages(
 id bigint generated always as identity primary key,
 link bigint not null references tc_private.links on delete cascade,
 author uuid not null references auth.users on delete cascade,
 body text not null,
 invite boolean not null,
 sent timestamptz not null default now(),
 opened boolean not null default false,
 check(char_length(btrim(body)) between 1 and 500),
 check(not invite or body ~ '^[A-Z0-9]{5}$')
);
create index tc_thread on tc_private.messages(link,id desc);
create index tc_author on tc_private.messages(author,sent);
create index tc_unread on tc_private.messages(link,author) where not opened;
revoke all on all tables in schema tc_private from public,anon,authenticated;
alter table tc_private.links enable row level security;
alter table tc_private.messages enable row level security;
alter table tc_private.activity enable row level security;

-- The private function checks membership for each operation. The API wrapper runs as caller.
create function tc_private.social(op text, peer text, payload text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid := auth.uid();
 other_id uuid;
 edge tc_private.links%rowtype;
 result jsonb;
begin
 if me is null then raise exception 'login_required'; end if;
 if op='offline' then
   delete from tc_private.activity where uid=me;
   return 'true';
 end if;
 if op='list' then
   insert into tc_private.activity(uid,game) values(me,coalesce(payload='game',false))
   on conflict(uid) do update set seen=now(),game=excluded.game
   where tc_private.activity.seen<now()-interval '20 seconds' or tc_private.activity.game<>excluded.game;
   select jsonb_agg(jsonb_build_object('id',p.user_id,'name',p.nickname,'handle',p.handle,'avatar',p.avatar,
     'state',case when l.accepted then 'friend' when l.recipient=me then 'in' else 'out' end,
     'online',l.accepted and a.seen>now()-interval '90 seconds',
     'playing',l.accepted and a.game and a.seen>now()-interval '90 seconds',
     'unread',(select count(*) from tc_private.messages m where m.link=l.id and m.author<>me and not m.opened))
     order by l.id desc) into result
   from tc_private.links l join public.tc_profiles p on p.user_id=case when l.sender=me then l.recipient else l.sender end
   left join tc_private.activity a on a.uid=p.user_id
   where me in(l.sender,l.recipient);
   return coalesce(result,'[]');
 end if;
 if op='find' then
   select jsonb_build_object('id',user_id,'name',nickname,'handle',handle,'avatar',avatar)
   into result from public.tc_profiles where handle=lower(btrim(peer)) and user_id<>me;
   return result;
 end if;
 other_id:=peer::uuid;
 if op='request' then
   if not exists(select from public.tc_profiles where user_id=me and handle is not null) then raise exception 'handle_required'; end if;
   if not exists(select from public.tc_profiles where user_id=other_id and handle is not null) then raise exception 'not_found'; end if;
   if (select count(*) from tc_private.links where sender=me and not accepted)>=30 then raise exception 'too_many';end if;
   insert into tc_private.links(sender,recipient) values(me,other_id) on conflict do nothing;
   return 'true';
 end if;
 select * into edge from tc_private.links where least(sender,recipient)=least(me,other_id)
 and greatest(sender,recipient)=greatest(me,other_id) and me<>other_id for update;
 if not found then raise exception 'not_connected';end if;
 if op='accept' and edge.recipient=me and not edge.accepted then
   update tc_private.links set accepted=true where id=edge.id;
 elsif op='remove' then
   delete from tc_private.links where id=edge.id;
 elsif edge.accepted and op in ('send','invite') then
   if (select count(*) from tc_private.messages where author=me and sent>now()-interval '1 minute')>=40 then raise exception 'too_many';end if;
   insert into tc_private.messages(link,author,body,invite) values(edge.id,me,btrim(payload),op='invite');
 elsif edge.accepted and op='chat' then
   select jsonb_agg(t order by t.id) into result from
     (select id,author=me as mine,body,invite,sent from tc_private.messages where link=edge.id order by id desc limit 100) t;
   update tc_private.messages set opened=true where link=edge.id and author<>me and not opened;
   return coalesce(result,'[]');
 else raise exception 'not_allowed';
 end if;
 return 'true';
end $$;
revoke all on function tc_private.social(text,text,text) from public,anon;
grant execute on function tc_private.social(text,text,text) to authenticated;
create function public.tc_social(op text,peer text default '',payload text default '')
returns jsonb language sql security invoker set search_path='' as $$
 select tc_private.social(op,peer,payload)
$$;
revoke all on function public.tc_social(text,text,text) from public,anon;
grant execute on function public.tc_social(text,text,text) to authenticated;
