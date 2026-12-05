-- Versioned application features. Existing migration history remains unchanged.
alter table public.events add column revision integer not null default 1,
 add column draft_key uuid,
 add column access_mode text not null default 'unlisted' check(access_mode in ('unlisted','invite_only')),
 add column party_limit integer not null default 1 check(party_limit between 1 and 20),
 add column rsvp_deadline timestamptz,
 add column gifting_deadline timestamptz,
 add column template text not null default 'classic-v1' check(template in ('classic-v1','celebration-v1','minimal-v1')),
 add column accent text not null default '#174d85' check(accent ~ '^#[a-fA-F0-9]{6}$'),
 add column cover_path text,
 add column deleted_at timestamptz,
 add column premium_until timestamptz,
 add column custom_questions jsonb not null default '[]',
 add column hide_branding boolean not null default false;
create unique index event_draft_key on public.events(owner_id,draft_key) where draft_key is not null;
alter table public.items add column hidden boolean not null default false, add column image_path text;
alter table public.reservations add column recovery_email text,add column recovery_token_encrypted text;
alter table public.rsvps add column session_hash text, add column token_hash text unique,
 add column members jsonb not null default '[]',add column answers jsonb not null default '{}',add column updated_at timestamptz not null default now();
create unique index rsvp_session on public.rsvps(event_id,session_hash) where session_hash is not null;
create table public.households(id uuid primary key default gen_random_uuid(),event_id uuid not null references public.events on delete cascade,label text not null check(length(label) between 1 and 120),limit_size integer not null check(limit_size between 1 and 20),token_hash text not null unique,revoked boolean not null default false);
alter table public.rsvps add column household_id uuid references public.households on delete cascade;
create unique index rsvp_household on public.rsvps(household_id) where household_id is not null;
create table public.event_members(event_id uuid references public.events on delete cascade,user_id uuid references auth.users on delete cascade,primary key(event_id,user_id));
create table public.outbox(id uuid primary key default gen_random_uuid(),event_id uuid references public.events on delete cascade,encrypted_payload text not null,dedupe text not null unique,due_at timestamptz not null default now(),status text not null default 'pending' check(status in ('pending','sending','sent','failed')),attempts integer not null default 0,lease_until timestamptz,created_at timestamptz not null default now());
create table public.media(id uuid primary key default gen_random_uuid(),event_id uuid references public.events on delete set null,path text not null unique,created_at timestamptz not null default now());
create table public.reports(id uuid primary key default gen_random_uuid(),event_id uuid references public.events on delete set null,reason text not null check(length(reason) between 1 and 2000),resolved boolean not null default false,created_at timestamptz not null default now());
create table public.audit(id uuid primary key default gen_random_uuid(),actor uuid,action text not null,resource uuid,created_at timestamptz not null default now());
create table public.rate_buckets(key text primary key,count integer not null,reset_at timestamptz not null);
create table public.event_tables(id uuid primary key default gen_random_uuid(),event_id uuid references public.events on delete cascade,label text not null,capacity integer not null check(capacity between 1 and 100),shape text not null default 'round' check(shape in ('round','rectangle')),x integer not null default 0,y integer not null default 0);
create table public.seats(id uuid primary key default gen_random_uuid(),table_id uuid references public.event_tables on delete cascade,rsvp_id uuid references public.rsvps on delete cascade,member_index integer not null check(member_index>=0),seat_number integer not null check(seat_number>0),unique(table_id,seat_number),unique(rsvp_id,member_index));
create table public.payments(id uuid primary key default gen_random_uuid(),event_id uuid references public.events on delete set null,owner_id uuid not null,amount integer not null check(amount>0),currency text not null default 'PHP',provider_id text unique,status text not null default 'pending',paid_at timestamptz,created_at timestamptz not null default now());
do $$ declare t text;begin foreach t in array array['households','event_members','outbox','media','reports','audit','rate_buckets','event_tables','seats','payments'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from anon, authenticated',t);execute format('grant all on public.%I to service_role',t);end loop;end $$;
grant all on public.events,public.items,public.rsvps,public.reservations to service_role;

create function public.can_manage(eid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.events e where e.id=eid and e.deleted_at is null and (e.owner_id=auth.uid() or (e.premium_until>now() and exists(select 1 from public.event_members m where m.event_id=e.id and m.user_id=auth.uid()))))
$$;
revoke all on function public.can_manage(uuid) from public;grant execute on function public.can_manage(uuid) to authenticated;
drop policy event_owner_read on public.events;
create policy event_owner_read on public.events for select to authenticated using(public.can_manage(id));
drop policy item_owner_read on public.items;
create policy item_owner_read on public.items for select to authenticated using(public.can_manage(event_id));
drop policy rsvp_owner_read on public.rsvps;
-- Token and session columns must not be readable through the host client.
revoke select on public.rsvps from authenticated;
grant select(id,event_id,name,attending,members,answers,household_id,created_at,updated_at) on public.rsvps to authenticated;
create policy rsvp_owner_read on public.rsvps for select to authenticated using(public.can_manage(event_id));
grant select(id,event_id,label,limit_size,revoked) on public.households to authenticated;
create policy household_host on public.households for select to authenticated using(public.can_manage(event_id));
grant select on public.event_tables,public.seats,public.event_members to authenticated;
create policy table_host on public.event_tables for select to authenticated using(public.can_manage(event_id));
create policy seats_host on public.seats for select to authenticated using(exists(select 1 from public.event_tables t where t.id=table_id and public.can_manage(t.event_id)));
create policy members_host on public.event_members for select to authenticated using(public.can_manage(event_id));

create function public.update_event(eid uuid,expected_revision integer,patch jsonb) returns void language plpgsql security definer set search_path='' as $$
declare e public.events;begin
 select * into e from public.events where id=eid for update;
 if not public.can_manage(eid) or e.revision<>expected_revision or e.status='canceled' or (e.expires_at is not null and e.expires_at<=now()) then raise exception 'Conflict or unavailable';end if;
 if (patch ? 'custom_questions' or patch ? 'hide_branding') and not coalesce(e.premium_until>now(),false) then raise exception 'Premium required';end if;
 update public.events set title=coalesce(patch->>'title',title),starts_at=coalesce((patch->>'starts_at')::timestamptz,starts_at),location=coalesce(patch->>'location',location),message=coalesce(patch->>'message',message),motif=coalesce(patch->>'motif',motif),minimum=coalesce((patch->>'minimum')::integer,minimum),maximum=coalesce((patch->>'maximum')::integer,maximum),has_wishlist=coalesce((patch->>'has_wishlist')::boolean,has_wishlist),access_mode=coalesce(patch->>'access_mode',access_mode),party_limit=coalesce((patch->>'party_limit')::integer,party_limit),rsvp_deadline=(patch->>'rsvp_deadline')::timestamptz,gifting_deadline=(patch->>'gifting_deadline')::timestamptz,template=coalesce(patch->>'template',template),accent=coalesce(patch->>'accent',accent),custom_questions=coalesce(patch->'custom_questions',custom_questions),hide_branding=coalesce((patch->>'hide_branding')::boolean,hide_branding),revision=revision+1 where id=eid;
end $$;
create function public.update_item(gift uuid,patch jsonb) returns void language plpgsql security definer set search_path='' as $$
declare i public.items;e public.events;begin
 select * into i from public.items where id=gift;
 select * into e from public.events where id=i.event_id for update;
 if not public.can_manage(e.id) or e.status='canceled' or (e.expires_at is not null and e.expires_at<=now()) then raise exception 'Unavailable';end if;
 select * into i from public.items where id=gift for update;
 -- Published identity/quantity is immutable for every item, avoiding a reservation-status oracle.
 if e.first_published_at is not null and (patch ? 'name' or patch ? 'variant' or patch ? 'quantity' or patch ? 'url') then raise exception 'Published gift identity is locked; hide it and add a new gift';end if;
 update public.items set name=coalesce(patch->>'name',name),variant=coalesce(patch->>'variant',variant),quantity=coalesce((patch->>'quantity')::integer,quantity),price=coalesce((patch->>'price')::integer,price),url=coalesce(patch->>'url',url),hidden=coalesce((patch->>'hidden')::boolean,hidden) where id=gift;
end $$;
create function public.create_household(eid uuid,label_text text,capacity integer,digest text) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;begin
 if not public.can_manage(eid) or digest !~ '^[a-f0-9]{64}$' then raise exception 'Unavailable';end if;
 if (select count(*) from public.households where event_id=eid)>=500 then raise exception 'Limit reached';end if;
 insert into public.households(event_id,label,limit_size,token_hash) values(eid,label_text,capacity,digest) returning id into result;return result;
end $$;
create function public.revoke_household(hid uuid) returns void language plpgsql security definer set search_path='' as $$
begin update public.households set revoked=true where id=hid and public.can_manage(event_id);if not found then raise exception 'Unavailable';end if;end $$;
create function public.guest_access(eid uuid,invite_digest text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.events e where e.id=eid and e.deleted_at is null and e.status='published' and e.expires_at>now() and (e.access_mode='unlisted' or exists(select 1 from public.households h where h.event_id=e.id and not h.revoked and h.token_hash=invite_digest)))
$$;
create function public.read_event_v2(public_slug text,invite_digest text) returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.events;h public.households;result jsonb;begin
 select * into e from public.events where slug=public_slug;
 if not public.guest_access(e.id,invite_digest) then return null;end if;
 select * into h from public.households where event_id=e.id and token_hash=invite_digest and not revoked;
 result=public.read_event(public_slug);
 return result||jsonb_build_object('id',e.id,'template',e.template,'accent',e.accent,'cover_path',e.cover_path,'rsvp_deadline',e.rsvp_deadline,'gifting_deadline',e.gifting_deadline,'party_limit',coalesce(h.limit_size,e.party_limit),'household_label',h.label,'custom_questions',case when e.premium_until>now() then e.custom_questions else '[]' end,'hide_branding',e.hide_branding and coalesce(e.premium_until>now(),false),'items',coalesce((select jsonb_agg(j) from jsonb_array_elements(result->'items') j join public.items i on i.id=(j->>'id')::uuid where not i.hidden and i.price between e.minimum and e.maximum),'[]'::jsonb));
end $$;
create function public.reserve_gift_v2(public_slug text,gift uuid,units integer,session_digest text,token_digest text,invite_digest text) returns void language plpgsql security definer set search_path='' as $$
declare e public.events;begin
 select * into e from public.events where slug=public_slug for share;
 if not public.guest_access(e.id,invite_digest) or (e.gifting_deadline is not null and e.gifting_deadline<=now()) or not exists(select 1 from public.items where id=gift and event_id=e.id and not hidden and price between e.minimum and e.maximum) then raise exception 'Unavailable';end if;
 if exists(select 1 from public.reservations where token_hash=token_digest and status='canceled') then raise exception 'Already canceled';end if;
 perform public.reserve_gift(public_slug,gift,units,session_digest,token_digest);
end $$;
create function public.save_rsvp(public_slug text,invite_digest text,session_digest text,management_digest text,guest_name text,going boolean,party jsonb,response_answers jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare e public.events;h public.households;r public.rsvps;cap integer;result uuid;begin
 select * into e from public.events where slug=public_slug for update;
 if not public.guest_access(e.id,invite_digest) or (e.rsvp_deadline is not null and e.rsvp_deadline<=now()) then raise exception 'Closed';end if;
 if session_digest !~ '^[a-f0-9]{64}$' or management_digest !~ '^[a-f0-9]{64}$' or jsonb_typeof(party)<>'array' or jsonb_typeof(response_answers)<>'object' or pg_column_size(response_answers)>8192 then raise exception 'Invalid input';end if;
 select * into h from public.households where event_id=e.id and token_hash=invite_digest and not revoked;
 cap=coalesce(h.limit_size,e.party_limit);
 if jsonb_array_length(party)>cap or (going and jsonb_array_length(party)<1) or exists(select 1 from jsonb_array_elements(party) p where jsonb_typeof(p)<>'string' or length(p#>>'{}') not between 1 and 120) then raise exception 'Invalid party size';end if;
 select * into r from public.rsvps where event_id=e.id and ((h.id is not null and household_id=h.id) or (h.id is null and session_hash=session_digest)) for update;
 if r.id is null then
 if (select count(*) from public.rsvps where event_id=e.id)>=500 then raise exception 'Limit reached';end if;
 insert into public.rsvps(event_id,name,attending,members,answers,session_hash,token_hash,household_id) values(e.id,guest_name,going,case when going then party else '[]' end,response_answers,session_digest,management_digest,h.id) returning id into result;
 else update public.rsvps set name=guest_name,attending=going,members=case when going then party else '[]' end,answers=response_answers,token_hash=management_digest,updated_at=now() where id=r.id returning id into result;end if;
 return result;
end $$;
create function public.edit_rsvp(management_digest text,going boolean,party jsonb) returns void language plpgsql security definer set search_path='' as $$
declare r public.rsvps;e public.events;cap integer;begin
 select * into r from public.rsvps where token_hash=management_digest;
 select * into e from public.events where id=r.event_id for update;
 if e.id is null or e.deleted_at is not null or e.status<>'published' or e.expires_at<=now() or e.rsvp_deadline<=now() then raise exception 'Unavailable';end if;
 if r.household_id is not null and not exists(select 1 from public.households where id=r.household_id and not revoked) then raise exception 'Revoked';end if;
 select coalesce((select limit_size from public.households where id=r.household_id),e.party_limit) into cap;
 if jsonb_typeof(party)<>'array' or jsonb_array_length(party)>cap or (going and jsonb_array_length(party)<1) or exists(select 1 from jsonb_array_elements(party) p where jsonb_typeof(p)<>'string' or length(p#>>'{}') not between 1 and 120) then raise exception 'Invalid party';end if;
 update public.rsvps set attending=going,members=case when going then party else '[]' end,updated_at=now() where id=r.id;
end $$;
create function public.consume_limit(bucket text,maximum integer,seconds integer) returns boolean language plpgsql security definer set search_path='' as $$
declare hits integer;begin
 insert into public.rate_buckets(key,count,reset_at) values(bucket,1,now()+make_interval(secs=>seconds)) on conflict(key) do update set count=case when rate_buckets.reset_at<=now() then 1 else rate_buckets.count+1 end,reset_at=case when rate_buckets.reset_at<=now() then now()+make_interval(secs=>seconds) else rate_buckets.reset_at end returning count into hits;
 return hits<=maximum;
end $$;
create function public.request_event_delete(eid uuid) returns void language plpgsql security definer set search_path='' as $$
begin update public.events set deleted_at=now(),status='unpublished' where id=eid and owner_id=auth.uid();if not found then raise exception 'Unavailable';end if;end $$;
create function public.claim_outbox(batch_size integer) returns setof public.outbox language sql security definer set search_path='' as $$
 update public.outbox set status='sending',attempts=attempts+1,lease_until=now()+interval '5 minutes' where id in (select id from public.outbox where due_at<=now() and attempts<5 and (status='pending' or (status='sending' and lease_until<now())) order by due_at for update skip locked limit least(batch_size,50)) returning *
$$;
create function public.assign_seat(tid uuid,rid uuid,member_no integer,seat_no integer) returns void language plpgsql security definer set search_path='' as $$
declare t public.event_tables;r public.rsvps;begin
 select * into t from public.event_tables where id=tid for update;
 if not public.can_manage(t.event_id) or not exists(select 1 from public.events where id=t.event_id and premium_until>now()) then raise exception 'Premium required';end if;
 select * into r from public.rsvps where id=rid for update;
 if r.event_id<>t.event_id or not r.attending or member_no<0 or member_no>=jsonb_array_length(r.members) or seat_no<1 or seat_no>t.capacity then raise exception 'Invalid assignment';end if;
 insert into public.seats(table_id,rsvp_id,member_index,seat_number) values(tid,rid,member_no,seat_no) on conflict(rsvp_id,member_index) do update set table_id=excluded.table_id,seat_number=excluded.seat_number;
end $$;
-- Guest RPCs are server-only. This prevents direct calls from bypassing application rate limits.
do $$ declare f record;begin for f in select p.oid::regprocedure signature,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('read_event','reserve_gift','manage_reservation','submit_rsvp','read_own_reservations','manage_own_reservation','guest_access','read_event_v2','reserve_gift_v2','save_rsvp','edit_rsvp','consume_limit','claim_outbox') loop execute format('revoke all on function %s from public,anon,authenticated',f.signature);execute format('grant execute on function %s to service_role',f.signature);end loop;end $$;
do $$ declare f record;begin for f in select p.oid::regprocedure signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('update_event','update_item','create_household','revoke_household','request_event_delete','assign_seat') loop execute format('revoke all on function %s from public,anon',f.signature);execute format('grant execute on function %s to authenticated',f.signature);end loop;end $$;
