alter table public.events add column font_preset text not null default 'system' check(font_preset in ('system','serif','rounded')),add column host_contact text not null default '' check(length(host_contact)<=300),add column children_welcome boolean not null default true,add column seating_published boolean not null default false;
alter table public.items add column description text not null default '' check(length(description)<=1000),add column notes text not null default '' check(length(notes)<=500),add column price_recorded_at timestamptz not null default now();
grant insert(template,accent,font_preset,host_contact,children_welcome) on public.events to authenticated;
grant insert(description,notes) on public.items to authenticated;
drop policy event_owner_insert on public.events;
create policy event_owner_insert on public.events for insert to authenticated with check(owner_id=auth.uid() and status='draft' and first_published_at is null and expires_at is null and premium_until is null and template in ('classic-v1','minimal-v1'));
alter table public.media drop constraint media_purpose_check;alter table public.media add constraint media_purpose_check check(purpose in ('cover','gallery','gift'));alter table public.media add column item_id uuid references public.items on delete set null;
create function public.reserve_gift_media(gift uuid,media_path text) returns uuid language plpgsql security definer set search_path='' as $$
declare i public.items;e public.events;result uuid;begin select * into i from public.items where id=gift;select * into e from public.events where id=i.event_id for update;
if not public.can_manage(e.id) or e.status='canceled' or e.expires_at<=now() or media_path !~ ('^'||e.id::text||'/[a-f0-9-]{36}\.webp$') then raise exception 'Unavailable';end if;
if (select count(*) from public.media where item_id=gift and event_id=e.id and (ready or created_at>now()-interval '1 hour'))>=2 then raise exception 'Image limit reached';end if;
insert into public.media(event_id,path,purpose,item_id) values(e.id,media_path,'gift',gift) returning id into result;return result;end $$;
create or replace function public.finish_media(mid uuid) returns void language plpgsql security definer set search_path='' as $$
declare m public.media;begin select * into m from public.media where id=mid;perform 1 from public.events where id=m.event_id for update;
if not public.can_manage(m.event_id) or (m.purpose='gallery' and not public.premium_manage(m.event_id)) then raise exception 'Unavailable';end if;
if m.purpose='cover' then update public.media set event_id=null where event_id=m.event_id and purpose='cover' and id<>mid and ready;update public.events set cover_path=m.path,revision=revision+1 where id=m.event_id;
elsif m.purpose='gift' then update public.media set event_id=null where item_id=m.item_id and purpose='gift' and id<>mid and ready;update public.items set image_path=m.path where id=m.item_id;end if;
update public.media set ready=true where id=mid;end $$;
create or replace function public.remove_media(mid uuid) returns void language plpgsql security definer set search_path='' as $$
declare m public.media;begin select * into m from public.media where id=mid;perform 1 from public.events where id=m.event_id for update;if not public.can_manage(m.event_id) then raise exception 'Unavailable';end if;update public.events set cover_path=null where id=m.event_id and cover_path=m.path;update public.items set image_path=null where id=m.item_id and image_path=m.path;update public.media set event_id=null where id=mid;end $$;
create function public.offline_rsvp(eid uuid,hid uuid,guest_name text,going boolean,party jsonb) returns void language plpgsql security definer set search_path='' as $$
begin perform 1 from public.events where id=eid for update;if not public.can_manage(eid) or jsonb_typeof(party)<>'array' or jsonb_array_length(party)>20 or (going and jsonb_array_length(party)<1) or exists(select 1 from jsonb_array_elements(party) p where jsonb_typeof(p)<>'string' or length(p#>>'{}') not between 1 and 120) then raise exception 'Invalid response';end if;
if hid is not null then perform 1 from public.households where id=hid and event_id=eid and not revoked and limit_size>=jsonb_array_length(party);if not found then raise exception 'Household unavailable';end if;end if;
if (select count(*) from public.rsvps where event_id=eid)>=500 then raise exception 'Limit reached';end if;
insert into public.rsvps(event_id,household_id,name,attending,members) values(eid,hid,guest_name,going,case when going then party else '[]' end) on conflict(household_id) where household_id is not null do update set name=excluded.name,attending=excluded.attending,members=excluded.members,updated_at=now();end $$;
create function public.publish_seating(eid uuid,published boolean) returns void language plpgsql security definer set search_path='' as $$
begin if not public.premium_manage(eid) then raise exception 'Premium required';end if;update public.events set seating_published=published where id=eid;end $$;
alter table public.outbox drop constraint outbox_status_check;alter table public.outbox add constraint outbox_status_check check(status in ('pending','sending','sent','failed','canceled'));
alter table public.outbox add column kind text not null default 'system' check(kind in ('system','reminder'));
grant select(id,event_id,due_at,status,kind) on public.outbox to authenticated;
create policy outbox_host_metadata on public.outbox for select to authenticated using(kind='reminder' and public.can_manage(event_id));
create function public.cancel_reminder(job uuid) returns void language plpgsql security definer set search_path='' as $$
begin update public.outbox set status='canceled',encrypted_payload='' where id=job and kind='reminder' and status='pending' and public.can_manage(event_id);if not found then raise exception 'Unavailable or already dispatched';end if;end $$;
create function public.cancel_event_reminders() returns trigger language plpgsql security definer set search_path='' as $$
begin if new.status in ('unpublished','canceled') or new.deleted_at is not null then update public.outbox set status='canceled',encrypted_payload='' where event_id=new.id and kind='reminder' and status='pending';end if;return new;end $$;
create trigger cancel_event_reminders after update on public.events for each row execute function public.cancel_event_reminders();
-- Extend prior functions without changing old migration snapshots.
do $$ declare body text;begin
select pg_get_functiondef('public.update_event(uuid,integer,jsonb)'::regprocedure) into body;body=replace(body,'set title=', 'set font_preset=coalesce(patch->>''font_preset'',font_preset),host_contact=coalesce(patch->>''host_contact'',host_contact),children_welcome=coalesce((patch->>''children_welcome'')::boolean,children_welcome),title=');execute body;
select pg_get_functiondef('public.update_item(uuid,jsonb)'::regprocedure) into body;body=replace(body,'set name=', 'set description=coalesce(patch->>''description'',description),notes=coalesce(patch->>''notes'',notes),price_recorded_at=case when patch ? ''price'' and (patch->>''price'')::integer<>price then now() else price_recorded_at end,name=');execute body;
select pg_get_functiondef('public.read_event_v2(text,text)'::regprocedure) into body;body=replace(body,'''id'',e.id,''template''','''id'',e.id,''font_preset'',e.font_preset,''host_contact'',e.host_contact,''children_welcome'',e.children_welcome,''template''');body=replace(body,'jsonb_agg(j) from','jsonb_agg(j||jsonb_build_object(''description'',i.description,''notes'',i.notes,''price_recorded_at'',i.price_recorded_at,''media_id'',(select m.id from public.media m where m.item_id=i.id and m.ready and m.event_id=e.id order by created_at desc limit 1))) from');execute body;
select pg_get_functiondef('public.reserve_media(uuid,text,text)'::regprocedure) into body;body=replace(body,'where event_id=eid and (ready','where event_id=eid and purpose<>''gift'' and (ready');execute body;
end $$;
do $$ declare f record;begin for f in select p.oid::regprocedure signature,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('reserve_gift_media','offline_rsvp','publish_seating','cancel_reminder','cancel_event_reminders') loop execute format('revoke all on function %s from public,anon,authenticated',f.signature);execute format('grant execute on function %s to service_role',f.signature);if f.proname<>'cancel_event_reminders' then execute format('grant execute on function %s to authenticated',f.signature);end if;end loop;end $$;
