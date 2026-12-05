create table public.account_deletions(user_id uuid primary key references auth.users on delete cascade,requested_at timestamptz not null default now());
alter table public.account_deletions enable row level security;revoke all on public.account_deletions from anon,authenticated;grant all on public.account_deletions to service_role;
create function public.request_account_delete() returns void language plpgsql security definer set search_path='' as $$
begin if auth.uid() is null then raise exception 'Unauthorized';end if;insert into public.account_deletions(user_id) values(auth.uid()) on conflict do nothing;update public.events set deleted_at=coalesce(deleted_at,now()),status='unpublished' where owner_id=auth.uid();end $$;
create function public.cancel_account_delete() returns void language plpgsql security definer set search_path='' as $$
declare requested timestamptz;begin select requested_at into requested from public.account_deletions where user_id=auth.uid() and requested_at+interval '30 days'>now() for update;if not found then raise exception 'Unavailable';end if;delete from public.account_deletions where user_id=auth.uid();update public.events set deleted_at=null where owner_id=auth.uid() and deleted_at=requested;end $$;
create function public.restore_event(eid uuid) returns void language plpgsql security definer set search_path='' as $$
begin update public.events set deleted_at=null,revision=revision+1 where id=eid and owner_id=auth.uid() and deleted_at+interval '30 days'>now() and not exists(select 1 from public.account_deletions where user_id=auth.uid());if not found then raise exception 'Unavailable';end if;end $$;
create function public.block_deleting_account() returns trigger language plpgsql security definer set search_path='' as $$
begin if exists(select 1 from public.account_deletions where user_id=new.owner_id) then raise exception 'Account deletion pending';end if;return new;end $$;
create trigger block_deleting before insert on public.events for each row execute function public.block_deleting_account();
alter table public.media add column purpose text not null default 'cover' check(purpose in ('cover','gallery')),add column ready boolean not null default false;
grant select(id,event_id,path,purpose,ready,created_at) on public.media to authenticated;
create policy media_host on public.media for select to authenticated using(public.can_manage(event_id));
create function public.reserve_media(eid uuid,media_path text,kind text) returns uuid language plpgsql security definer set search_path='' as $$
declare e public.events;result uuid;begin select * into e from public.events where id=eid for update;
if not public.can_manage(eid) or e.status='canceled' or e.expires_at<=now() or media_path !~ ('^'||eid::text||'/[a-f0-9-]{36}\.webp$') then raise exception 'Unavailable';end if;
if kind='gallery' and not public.premium_manage(eid) then raise exception 'Premium required';end if;
if (select count(*) from public.media where event_id=eid and (ready or created_at>now()-interval '1 hour'))>=(case when public.premium_manage(eid) then 22 else 2 end) then raise exception 'Media limit reached';end if;
insert into public.media(event_id,path,purpose) values(eid,media_path,kind) returning id into result;return result;end $$;
create function public.finish_media(mid uuid) returns void language plpgsql security definer set search_path='' as $$
declare m public.media;begin select * into m from public.media where id=mid;
perform 1 from public.events where id=m.event_id for update;
if not public.can_manage(m.event_id) or (m.purpose='gallery' and not public.premium_manage(m.event_id)) then raise exception 'Unavailable';end if;
if m.purpose='cover' then update public.media set event_id=null where event_id=m.event_id and purpose='cover' and id<>mid and ready;update public.events set cover_path=m.path,revision=revision+1 where id=m.event_id;end if;
update public.media set ready=true where id=mid;
end $$;
create function public.remove_media(mid uuid) returns void language plpgsql security definer set search_path='' as $$
declare m public.media;begin select * into m from public.media where id=mid;perform 1 from public.events where id=m.event_id for update;if not public.can_manage(m.event_id) then raise exception 'Unavailable';end if;update public.events set cover_path=null where id=m.event_id and cover_path=m.path;update public.media set event_id=null where id=mid;end $$;
create function public.read_gallery(eid uuid,invite_digest text) returns table(id uuid) language sql stable security definer set search_path='' as $$
select m.id from public.media m join public.events e on e.id=m.event_id where m.event_id=eid and m.purpose='gallery' and m.ready and e.premium_until>now() and public.guest_access(eid,invite_digest)
$$;
drop index public.rsvp_session;create unique index rsvp_session on public.rsvps(event_id,session_hash) where session_hash is not null and household_id is null;
create function public.recovery_records(email_digest text) returns table(id uuid,recovery_token_encrypted text) language sql stable security definer set search_path='' as $$
select r.id,r.recovery_token_encrypted from public.reservations r join public.items i on i.id=r.item_id join public.events e on e.id=i.event_id where r.recovery_email=email_digest and e.expires_at+interval '30 days'>now() and (e.deleted_at is null or e.deleted_at+interval '30 days'>now()) limit 20
$$;
-- Preserve deadlines when a partial Premium settings update omits them.
-- Recreate using the existing implementation with two carefully scoped replacements.
do $$ declare body text;begin select pg_get_functiondef('public.update_event(uuid,integer,jsonb)'::regprocedure) into body;body=replace(body,'rsvp_deadline=(patch->>''rsvp_deadline'')::timestamptz','rsvp_deadline=case when patch ? ''rsvp_deadline'' then (patch->>''rsvp_deadline'')::timestamptz else rsvp_deadline end');body=replace(body,'gifting_deadline=(patch->>''gifting_deadline'')::timestamptz','gifting_deadline=case when patch ? ''gifting_deadline'' then (patch->>''gifting_deadline'')::timestamptz else gifting_deadline end');execute body;end $$;
create or replace function public.request_event_delete(eid uuid) returns void language plpgsql security definer set search_path='' as $$
begin update public.events set deleted_at=coalesce(deleted_at,now()),status='unpublished' where id=eid and owner_id=auth.uid();if not found then raise exception 'Unavailable';end if;end $$;
drop policy item_owner_insert on public.items;
create policy item_owner_insert on public.items for insert to authenticated with check(public.can_manage(event_id) and exists(select 1 from public.events where id=event_id and has_wishlist and price between minimum and maximum and status<>'canceled' and (expires_at is null or expires_at>now())));
do $$ declare f record;begin for f in select p.oid::regprocedure signature,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('request_account_delete','cancel_account_delete','restore_event','block_deleting_account','reserve_media','finish_media','remove_media','read_gallery','recovery_records') loop execute format('revoke all on function %s from public,anon,authenticated',f.signature);execute format('grant execute on function %s to service_role',f.signature);if f.proname in ('request_account_delete','cancel_account_delete','restore_event','reserve_media','finish_media','remove_media') then execute format('grant execute on function %s to authenticated',f.signature);end if;end loop;end $$;
