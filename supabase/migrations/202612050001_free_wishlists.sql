-- Standalone, read-only guest wishlists. These tables never participate in reservations.
create table public.free_wishlists (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique check(slug ~ '^[a-f0-9]{36}$'),
 management_hash text not null unique check(management_hash ~ '^[a-f0-9]{64}$'),
 title text not null check(length(title) between 1 and 120),
 message text not null default '' check(length(message)<=1000),
 revision integer not null default 1,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '30 days',
 blocked_at timestamptz
);
create table public.free_wishlist_items (
 id uuid primary key,
 wishlist_id uuid not null references public.free_wishlists on delete cascade,
 name text not null check(length(name) between 1 and 150),
 price integer not null check(price between 0 and 1000000000),
 quantity integer not null default 1 check(quantity between 1 and 100),
 variant text not null default '' check(length(variant)<=200),
 url text not null default '' check(length(url)<=2000 and (url='' or url ~ '^https://')),
 description text not null default '' check(length(description)<=1000),
 notes text not null default '' check(length(notes)<=500),
 image_id uuid,
 created_at timestamptz not null default now()
);
create index free_items_parent on public.free_wishlist_items(wishlist_id);
create index free_wishlist_expiry on public.free_wishlists(expires_at);
create table public.free_wishlist_images (
 id uuid primary key default gen_random_uuid(),
 item_id uuid references public.free_wishlist_items on delete set null,
 path text not null unique,
 ready boolean not null default false,
 created_at timestamptz not null default now()
);
alter table public.free_wishlist_items add foreign key(image_id) references public.free_wishlist_images on delete set null;
create index free_images_item on public.free_wishlist_images(item_id);
create table public.free_wishlist_tombstones(slug text primary key, deleted_at timestamptz not null default now());
alter table public.reports add column free_wishlist_id uuid references public.free_wishlists on delete set null;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('free-wishlist-media','free-wishlist-media',false,524288,array['image/webp']) on conflict(id) do nothing;

do $$ declare t text; begin
 foreach t in array array['free_wishlists','free_wishlist_items','free_wishlist_images','free_wishlist_tombstones'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;

create function public.create_free_wishlist(public_slug text,credential text,list_title text,list_message text)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if exists(select 1 from public.free_wishlist_tombstones where slug=public_slug) then raise exception 'Unavailable'; end if;
 insert into public.free_wishlists(slug,management_hash,title,message) values(public_slug,credential,list_title,list_message)
 on conflict(management_hash) do nothing returning id into result;
 if result is null then
  select id into result from public.free_wishlists where management_hash=credential and slug=public_slug and expires_at>now() and blocked_at is null;
 end if;
 if result is null then raise exception 'Unavailable'; end if;
 return result;
end $$;

-- Single locking/authorization boundary reused by all private mutations.
create function public.lock_free_wishlist(credential text,expected_revision integer)
returns public.free_wishlists language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists;
begin
 select * into w from public.free_wishlists where management_hash=credential for update;
 if w.id is null or w.expires_at<=now() or w.blocked_at is not null or (expected_revision is not null and w.revision<>expected_revision) then raise exception 'Unavailable or stale'; end if;
 return w;
end $$;

create function public.free_wishlist_view(wid uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',w.id,'slug',w.slug,'title',w.title,'message',w.message,'revision',w.revision,'expires_at',w.expires_at,
 'items',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'name',i.name,'price',i.price,'quantity',i.quantity,'variant',i.variant,'url',i.url,'description',i.description,'notes',i.notes,'image_id',i.image_id) order by i.created_at,i.id) from public.free_wishlist_items i where i.wishlist_id=w.id),'[]'::jsonb))
 from public.free_wishlists w where w.id=wid and w.expires_at>now() and w.blocked_at is null
$$;
create function public.read_free_wishlist(public_slug text) returns jsonb language sql stable security definer set search_path='' as $$
 select public.free_wishlist_view(id) from public.free_wishlists where slug=public_slug
$$;
create function public.read_owned_free_wishlist(credential text) returns jsonb language sql stable security definer set search_path='' as $$
 select public.free_wishlist_view(id) from public.free_wishlists where management_hash=credential
$$;
create function public.edit_free_wishlist(credential text,expected_revision integer,list_title text,list_message text)
returns void language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists;
begin
 w=public.lock_free_wishlist(credential,expected_revision);
 update public.free_wishlists set title=list_title,message=list_message,revision=revision+1 where id=w.id;
end $$;
create function public.write_free_wishlist_item(credential text,expected_revision integer,gift uuid,patch jsonb,remove_item boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists; parent uuid;
begin
 w=public.lock_free_wishlist(credential,expected_revision);
 select wishlist_id into parent from public.free_wishlist_items where id=gift;
 if parent is not null and parent<>w.id then raise exception 'Unavailable'; end if;
 if remove_item then
  delete from public.free_wishlist_items where id=gift and wishlist_id=w.id;
  if not found then raise exception 'Unavailable'; end if;
 else
  if parent is null and (select count(*) from public.free_wishlist_items where wishlist_id=w.id)>=30 then raise exception 'Gift limit reached'; end if;
  insert into public.free_wishlist_items(id,wishlist_id,name,price,quantity,variant,url,description,notes)
  values(gift,w.id,patch->>'name',(patch->>'price')::integer,(patch->>'quantity')::integer,patch->>'variant',patch->>'url',patch->>'description',patch->>'notes')
  on conflict(id) do update set name=excluded.name,price=excluded.price,quantity=excluded.quantity,variant=excluded.variant,url=excluded.url,description=excluded.description,notes=excluded.notes;
 end if;
 update public.free_wishlists set revision=revision+1 where id=w.id;
end $$;
create function public.reserve_free_wishlist_image(credential text,expected_revision integer,gift uuid,media_path text)
returns uuid language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists; mid uuid;
begin
 w=public.lock_free_wishlist(credential,expected_revision);
 if not exists(select 1 from public.free_wishlist_items where id=gift and wishlist_id=w.id)
 or media_path !~ ('^'||w.id::text||'/[a-f0-9-]{36}\.webp$') then raise exception 'Unavailable'; end if;
 if (select count(*) from public.free_wishlist_images m join public.free_wishlist_items i on i.id=m.item_id where i.wishlist_id=w.id and not m.ready)>=3 then raise exception 'Upload limit'; end if;
 insert into public.free_wishlist_images(item_id,path) values(gift,media_path) returning id into mid;
 return mid;
end $$;
create function public.finish_free_wishlist_image(credential text,expected_revision integer,gift uuid,media_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists; previous uuid;
begin
 w=public.lock_free_wishlist(credential,expected_revision);
 select image_id into previous from public.free_wishlist_items where id=gift and wishlist_id=w.id;
 if not found then raise exception 'Unavailable'; end if;
 if media_id is not null then
  update public.free_wishlist_images set ready=true where id=media_id and item_id=gift and not ready;
  if not found then raise exception 'Unavailable'; end if;
 end if;
 update public.free_wishlist_items set image_id=media_id where id=gift;
 update public.free_wishlist_images set item_id=null where id=previous and id is distinct from media_id;
 update public.free_wishlists set revision=revision+1 where id=w.id;
end $$;
create function public.delete_free_wishlist(credential text)
returns void language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists;
begin
 w=public.lock_free_wishlist(credential,null);
 insert into public.free_wishlist_tombstones(slug) values(w.slug) on conflict do nothing;
 delete from public.free_wishlists where id=w.id;
end $$;
create function public.cleanup_free_wishlists() returns integer language plpgsql security definer set search_path='' as $$
declare n integer; w public.free_wishlists;
begin
 n=0;
 for w in select * from public.free_wishlists where expires_at<=now() for update skip locked loop
  insert into public.free_wishlist_tombstones(slug) values(w.slug) on conflict do nothing;
  delete from public.free_wishlists where id=w.id; n=n+1;
 end loop;
 update public.free_wishlist_images set item_id=null where not ready and created_at<now()-interval '1 hour';
 return n;
end $$;

-- Preserve event moderation while covering account-free shared content.
create or replace function public.moderate_report(report_id uuid,block_event boolean,actor_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare r public.reports;
begin
 select * into r from public.reports where id=report_id for update;
 if not found then return false; end if;
 if block_event then
  update public.events set status='canceled',revision=revision+1 where id=r.event_id;
  update public.free_wishlists set blocked_at=now(),revision=revision+1 where id=r.free_wishlist_id;
 end if;
 update public.reports set resolved=true where id=report_id;
 insert into public.audit(actor,action,resource) values(actor_id,case when block_event then 'abuse_canceled' else 'report_resolved' end,coalesce(r.event_id,r.free_wishlist_id));
 return true;
end $$;

do $$ declare f record; begin
 for f in select p.oid::regprocedure signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in
 ('create_free_wishlist','lock_free_wishlist','free_wishlist_view','read_free_wishlist','read_owned_free_wishlist','edit_free_wishlist','write_free_wishlist_item','reserve_free_wishlist_image','finish_free_wishlist_image','delete_free_wishlist','cleanup_free_wishlists') loop
 execute format('revoke all on function %s from public,anon,authenticated',f.signature);
 execute format('grant execute on function %s to service_role',f.signature);
 end loop;
end $$;
