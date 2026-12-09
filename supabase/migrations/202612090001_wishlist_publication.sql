-- Preserve every existing shared link. New application code explicitly creates drafts.
alter table public.free_wishlists add column published_at timestamptz;
update public.free_wishlists set published_at=created_at;

drop function public.create_free_wishlist(text,text,text,text,uuid);
create function public.create_free_wishlist(public_slug text,credential text,list_title text,list_message text,account_owner uuid default null,start_as_draft boolean default false)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if account_owner is not null and not public.active_wishlist_account(account_owner) then raise exception 'Account unavailable'; end if;
 if exists(select 1 from public.free_wishlist_tombstones where slug=public_slug) then raise exception 'Unavailable'; end if;
 insert into public.free_wishlists(slug,management_hash,title,message,owner_id,published_at)
 values(public_slug,credential,list_title,list_message,account_owner,case when start_as_draft then null else now() end)
 on conflict(management_hash) do nothing returning id into result;
 if result is null then
  select id into result from public.free_wishlists where management_hash=credential and slug=public_slug
  and owner_id is not distinct from account_owner and public.free_wishlist_available(id);
 end if;
 if result is null then raise exception 'Unavailable'; end if;
 return result;
end $$;

create function public.free_wishlist_publicly_available(wid uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select public.free_wishlist_available(wid) and exists(
  select 1 from public.free_wishlists where id=wid and published_at is not null)
$$;

create function public.publish_free_wishlist(credential text,expected_revision integer)
returns void language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists;
begin
 if expected_revision is null or expected_revision<1 then raise exception 'Revision required'; end if;
 w=public.lock_free_wishlist(credential,null);
 -- Safe retries never change the original publication or expiration date.
 if w.published_at is not null then return; end if;
 if w.revision<>expected_revision then raise exception 'Unavailable or stale'; end if;
 if not exists(select 1 from public.free_wishlist_items where wishlist_id=w.id) then raise exception 'Add a gift before publishing'; end if;
 update public.free_wishlists set published_at=now(),revision=revision+1 where id=w.id;
end $$;

create or replace function public.read_owned_free_wishlist(credential text)
returns jsonb language sql stable security definer set search_path='' as $$
 select public.free_wishlist_view(w.id) || jsonb_build_object(
 'published_at',w.published_at,'account_linked',w.owner_id is not null,'item_limit',public.free_wishlist_item_limit(w.owner_id))
 from public.free_wishlists w where w.management_hash=credential
$$;

create or replace function public.read_free_wishlist(public_slug text)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_set(document,'{items}',coalesce((
   select jsonb_agg(case
     when (item->>'kind'='cash' and not (document->>'show_goals')::boolean)
       or (item->>'kind'='item' and not (document->>'show_prices')::boolean)
     then jsonb_set(item,'{price}','null'::jsonb) else item end order by position)
   from jsonb_array_elements(document->'items') with ordinality as gifts(item,position)
 ),'[]'::jsonb))
 from (select public.free_wishlist_view(id) as document from public.free_wishlists
       where slug=public_slug and public.free_wishlist_publicly_available(id)) as visible
 where document is not null
$$;

-- One projection verifies active lists and current, ready media for both access modes.
create function public.free_wishlist_image_view(media_id uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('path',m.path,'payment_qr',m.payment_method_id is not null,'wishlist_id',w.id)
 from public.free_wishlist_images m
 join public.free_wishlist_items i on i.id=m.item_id
 join public.free_wishlists w on w.id=i.wishlist_id
 where m.id=media_id and m.ready and public.free_wishlist_available(w.id)
 and ((m.payment_method_id is null and i.kind='item' and i.image_id=m.id)
 or (i.kind='cash' and exists(select 1 from public.free_wishlist_payment_methods p where p.id=m.payment_method_id and p.item_id=i.id and p.image_id=m.id)))
$$;

create or replace function public.read_free_wishlist_image(media_id uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select document-'wishlist_id' from (select public.free_wishlist_image_view(media_id) document) media
 where public.free_wishlist_publicly_available((document->>'wishlist_id')::uuid)
$$;

create function public.read_owned_free_wishlist_image(media_id uuid,credential text)
returns jsonb language sql stable security definer set search_path='' as $$
 select document-'wishlist_id' from (select public.free_wishlist_image_view(media_id) document) media
 where exists(select 1 from public.free_wishlists w where w.id=(document->>'wishlist_id')::uuid and w.management_hash=credential)
$$;

do $$ declare f record; begin
 for f in select p.oid::regprocedure signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname in
 ('create_free_wishlist','free_wishlist_publicly_available','publish_free_wishlist','free_wishlist_image_view','read_owned_free_wishlist_image') loop
 execute format('revoke all on function %s from public,anon,authenticated',f.signature);
 execute format('grant execute on function %s to service_role',f.signature);
 end loop;
end $$;
