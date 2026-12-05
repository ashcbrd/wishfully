create extension if not exists pgcrypto;
create table public.events (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id),
 slug text not null unique, title text not null check(length(title) between 1 and 120), starts_at timestamptz not null,
 location text not null check(length(location) between 1 and 500), message text not null default '' check(length(message)<=2000),
 motif text not null default '' check(length(motif)<=200), has_wishlist boolean not null default true,
 minimum integer not null check(minimum>=0), maximum integer not null check(maximum>=minimum),
 status text not null default 'draft' check(status in ('draft','published','unpublished','canceled')),
 first_published_at timestamptz, expires_at timestamptz, created_at timestamptz not null default now()
);
create table public.items (
 id uuid primary key default gen_random_uuid(),event_id uuid not null references public.events(id) on delete cascade,
 name text not null check(length(name) between 1 and 150),price integer not null check(price>=0),
 quantity integer not null check(quantity between 1 and 100),variant text not null default '' check(length(variant)<=200),
 url text not null default '' check(url='' or url ~ '^https://'),created_at timestamptz not null default now()
);
create table public.reservations (
 id uuid primary key default gen_random_uuid(),item_id uuid not null references public.items(id) on delete cascade,
 quantity integer not null check(quantity between 1 and 100),session_hash text not null check(session_hash ~ '^[a-f0-9]{64}$'),
 token_hash text not null unique check(token_hash ~ '^[a-f0-9]{64}$'),
 status text not null default 'reserved' check(status in ('reserved','purchased','canceled')),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index reservation_item on public.reservations(item_id);
create table public.rsvps(id uuid primary key default gen_random_uuid(),event_id uuid not null references public.events(id) on delete cascade,name text not null check(length(name) between 1 and 120),attending boolean not null,created_at timestamptz not null default now());
alter table public.events enable row level security;
alter table public.items enable row level security;
alter table public.reservations enable row level security;
alter table public.rsvps enable row level security;
revoke all on public.events,public.items,public.reservations,public.rsvps from anon,authenticated;
grant select,insert on public.events,public.items to authenticated;
grant select on public.rsvps to authenticated;
create policy event_owner_read on public.events for select to authenticated using(owner_id=auth.uid());
create policy event_owner_insert on public.events for insert to authenticated with check(owner_id=auth.uid() and status='draft' and first_published_at is null and expires_at is null);
create policy item_owner_read on public.items for select to authenticated using(exists(select 1 from public.events where id=event_id and owner_id=auth.uid()));
create policy item_owner_insert on public.items for insert to authenticated with check(exists(select 1 from public.events where id=event_id and owner_id=auth.uid() and has_wishlist and price between minimum and maximum and status<>'canceled' and (expires_at is null or expires_at>now())));
create policy rsvp_owner_read on public.rsvps for select to authenticated using(exists(select 1 from public.events where id=event_id and owner_id=auth.uid()));
create function public.set_event_state(eid uuid,target text) returns void language plpgsql security definer set search_path='' as $$
begin
 if target not in ('published','unpublished','canceled') then raise exception 'Invalid state';end if;
 update public.events set status=target,first_published_at=case when target='published' then coalesce(first_published_at,now()) else first_published_at end,expires_at=case when target='published' then coalesce(expires_at,now()+interval '30 days') else expires_at end where id=eid and owner_id=auth.uid() and status<>'canceled' and (expires_at is null or expires_at>now());
 if not found then raise exception 'Unavailable';end if;
end $$;
create function public.read_event(public_slug text) returns jsonb language sql security definer set search_path='' as $$
select jsonb_build_object('title',e.title,'starts_at',e.starts_at,'location',e.location,'message',e.message,'motif',e.motif,'has_wishlist',e.has_wishlist,'items',case when e.has_wishlist then coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'name',i.name,'price',i.price,'quantity',i.quantity,'variant',i.variant,'url',i.url,'available',i.quantity-coalesce((select sum(r.quantity) from public.reservations r where r.item_id=i.id and r.status in ('reserved','purchased')),0))) from public.items i where i.event_id=e.id),'[]'::jsonb) else '[]'::jsonb end) from public.events e where e.slug=public_slug and e.status='published' and e.expires_at>now()
$$;
create function public.reserve_gift(public_slug text,gift uuid,units integer,session_digest text,token_digest text) returns void language plpgsql security definer set search_path='' as $$
declare capacity integer; used bigint; selected_event uuid;
begin
 if units is null or units<1 or units>100 or session_digest !~ '^[a-f0-9]{64}$' or token_digest !~ '^[a-f0-9]{64}$' then raise exception 'Invalid reservation';end if;
 select id into selected_event from public.events where slug=public_slug and status='published' and has_wishlist and expires_at>now() for share;
 if selected_event is null then raise exception 'Unavailable';end if;
 select quantity into capacity from public.items where id=gift and public.items.event_id=selected_event for update;
 if capacity is null then raise exception 'Unavailable';end if;
 if exists(select 1 from public.reservations where token_hash=token_digest and session_hash=session_digest and item_id=gift and quantity=units) then return;end if;
 -- Serialize guest quotas across different gifts, not just within one item.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(session_digest,0));
 if (select count(*) from public.reservations where session_hash=session_digest and created_at>now()-interval '1 hour')>=20 then raise exception 'Limit reached';end if;
 select coalesce(sum(quantity),0) into used from public.reservations where item_id=gift and status in ('reserved','purchased');
 if used+units>capacity then raise exception 'Taken';end if;
 insert into public.reservations(item_id,quantity,session_hash,token_hash) values(gift,units,session_digest,token_digest);
end $$;
create function public.manage_reservation(token_digest text,target text) returns void language plpgsql security definer set search_path='' as $$
declare r public.reservations; gift uuid;
begin
 if target not in ('reserved','purchased','canceled') or token_digest !~ '^[a-f0-9]{64}$' then raise exception 'Invalid request';end if;
 select item_id into gift from public.reservations where token_hash=token_digest;
 if gift is null then raise exception 'Unavailable';end if;
 perform 1 from public.items where id=gift for update;
 select * into r from public.reservations where token_hash=token_digest for update;
 if not exists(select 1 from public.items i join public.events e on e.id=i.event_id where i.id=gift and e.expires_at+interval '30 days'>now()) then raise exception 'Unavailable';end if;
 if r.status='canceled' then if target='canceled' then return;else raise exception 'Already canceled';end if;end if;
 if r.status='purchased' and target='canceled' then raise exception 'Correct purchased status before releasing';end if;
 update public.reservations set status=target,updated_at=now() where id=r.id;
end $$;
create function public.submit_rsvp(public_slug text,guest_name text,going boolean) returns void language plpgsql security definer set search_path='' as $$
declare eid uuid;
begin
 select id into eid from public.events where slug=public_slug and status='published' and expires_at>now() for update;
 if eid is null then raise exception 'Unavailable';end if;
 if (select count(*) from public.rsvps where event_id=eid)>=500 then raise exception 'Limit reached';end if;
 insert into public.rsvps(event_id,name,attending) values(eid,trim(guest_name),going);
end $$;
revoke all on function public.set_event_state(uuid,text),public.read_event(text),public.reserve_gift(text,uuid,integer,text,text),public.manage_reservation(text,text),public.submit_rsvp(text,text,boolean) from public;
grant execute on function public.set_event_state(uuid,text) to authenticated;
grant execute on function public.read_event(text),public.reserve_gift(text,uuid,integer,text,text),public.manage_reservation(text,text),public.submit_rsvp(text,text,boolean) to anon,authenticated;
create function public.read_own_reservations(session_digest text) returns table(id uuid,name text,status text,quantity integer) language sql security definer set search_path='' as $$
 select r.id,i.name,r.status,r.quantity from public.reservations r join public.items i on i.id=r.item_id join public.events e on e.id=i.event_id where r.session_hash=session_digest and e.expires_at+interval '30 days'>now()
$$;
create function public.manage_own_reservation(session_digest text,reservation_id uuid,target text) returns void language plpgsql security definer set search_path='' as $$
declare credential text;
begin
 select token_hash into credential from public.reservations where id=reservation_id and session_hash=session_digest;
 if credential is null then raise exception 'Unavailable';end if;
 perform public.manage_reservation(credential,target);
end $$;
revoke all on function public.read_own_reservations(text),public.manage_own_reservation(text,uuid,text) from public;
grant execute on function public.read_own_reservations(text),public.manage_own_reservation(text,uuid,text) to anon,authenticated;
