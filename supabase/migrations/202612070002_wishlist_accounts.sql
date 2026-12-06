-- Account-free lists remain editable by their private link. Account ownership is permanent.
-- Existing gifts are never removed when the new 10/20 insertion limits take effect.
alter table public.free_wishlists add column owner_id uuid references auth.users on delete cascade;
create index free_wishlist_owner on public.free_wishlists(owner_id) where owner_id is not null;

create function public.free_wishlist_item_limit(account_owner uuid)
returns integer language sql immutable set search_path='' as $$
 select case when account_owner is null then 10 else 20 end
$$;

create function public.active_wishlist_account(account_owner uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users u where u.id=account_owner and u.email_confirmed_at is not null
 and (u.banned_until is null or u.banned_until<=now())
 and not exists(select 1 from public.account_deletions d where d.user_id=u.id))
$$;

create function public.free_wishlist_available(wid uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.free_wishlists w where w.id=wid and w.expires_at>now() and w.blocked_at is null
 and (w.owner_id is null or public.active_wishlist_account(w.owner_id)))
$$;

create or replace function public.lock_free_wishlist(credential text,expected_revision integer)
returns public.free_wishlists language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists;
begin
 select * into w from public.free_wishlists where management_hash=credential for update;
 if w.id is null or not public.free_wishlist_available(w.id) or (expected_revision is not null and w.revision<>expected_revision) then raise exception 'Unavailable or stale'; end if;
 return w;
end $$;

drop function public.create_free_wishlist(text,text,text,text);
create function public.create_free_wishlist(public_slug text,credential text,list_title text,list_message text,account_owner uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if account_owner is not null and not public.active_wishlist_account(account_owner) then raise exception 'Account unavailable'; end if;
 if exists(select 1 from public.free_wishlist_tombstones where slug=public_slug) then raise exception 'Unavailable'; end if;
 insert into public.free_wishlists(slug,management_hash,title,message,owner_id)
 values(public_slug,credential,list_title,list_message,account_owner)
 on conflict(management_hash) do nothing returning id into result;
 if result is null then
  select id into result from public.free_wishlists where management_hash=credential and slug=public_slug
  and owner_id is not distinct from account_owner and public.free_wishlist_available(id);
 end if;
 if result is null then raise exception 'Unavailable'; end if;
 return result;
end $$;

create function public.claim_free_wishlist(credential text,account_owner uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists;
begin
 if not public.active_wishlist_account(account_owner) then raise exception 'Account unavailable'; end if;
 w=public.lock_free_wishlist(credential,null);
 if w.owner_id is not null and w.owner_id<>account_owner then raise exception 'Already claimed'; end if;
 if w.owner_id is null then
  update public.free_wishlists set owner_id=account_owner,revision=revision+1 where id=w.id;
 end if;
 return w.id;
end $$;

-- Include account cascades in the existing deletion ledger; no list may be revived by restore.
create function public.record_free_wishlist_deletion()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.free_wishlist_tombstones(slug) values(old.slug) on conflict do nothing;
 return old;
end $$;
create trigger free_wishlist_deleted before delete on public.free_wishlists
for each row execute function public.record_free_wishlist_deletion();

create or replace function public.free_wishlist_view(wid uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',w.id,'slug',w.slug,'title',w.title,'message',w.message,'revision',w.revision,'expires_at',w.expires_at,
 'items',coalesce((select jsonb_agg(jsonb_build_object(
 'id',i.id,'kind',i.kind,'name',i.name,'price',i.price,'quantity',i.quantity,'variant',i.variant,'url',i.url,'description',i.description,'notes',i.notes,'image_id',i.image_id,
 'payment_methods',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'provider',p.provider,'recipient',p.recipient,'account',p.account,'image_id',p.image_id) order by p.created_at,p.id)
 from public.free_wishlist_payment_methods p where p.item_id=i.id),'[]'::jsonb)
 ) order by i.created_at,i.id) from public.free_wishlist_items i where i.wishlist_id=w.id),'[]'::jsonb))
 from public.free_wishlists w where w.id=wid and public.free_wishlist_available(w.id)
$$;

create or replace function public.read_owned_free_wishlist(credential text)
returns jsonb language sql stable security definer set search_path='' as $$
 select public.free_wishlist_view(w.id) || jsonb_build_object(
 'account_linked',w.owner_id is not null,'item_limit',public.free_wishlist_item_limit(w.owner_id))
 from public.free_wishlists w where w.management_hash=credential
$$;

create or replace function public.write_free_wishlist_item(credential text,expected_revision integer,gift uuid,patch jsonb,remove_item boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists; parent uuid; old_kind text; new_kind text;
begin
 w=public.lock_free_wishlist(credential,expected_revision);
 select wishlist_id,kind into parent,old_kind from public.free_wishlist_items where id=gift;
 if parent is not null and parent<>w.id then raise exception 'Unavailable'; end if;
 if remove_item then
  delete from public.free_wishlist_items where id=gift and wishlist_id=w.id;
  if not found then raise exception 'Unavailable'; end if;
 else
  new_kind=coalesce(patch->>'kind','item');
  if old_kind is not null and old_kind<>new_kind then raise exception 'Gift type cannot be changed'; end if;
  if parent is null and (select count(*) from public.free_wishlist_items where wishlist_id=w.id)>=public.free_wishlist_item_limit(w.owner_id) then raise exception 'Gift limit reached'; end if;
  insert into public.free_wishlist_items(id,wishlist_id,kind,name,price,quantity,variant,url,description,notes)
  values(gift,w.id,new_kind,patch->>'name',(patch->>'price')::integer,(patch->>'quantity')::integer,patch->>'variant',patch->>'url',patch->>'description',patch->>'notes')
  on conflict(id) do update set name=excluded.name,price=excluded.price,quantity=excluded.quantity,variant=excluded.variant,url=excluded.url,description=excluded.description,notes=excluded.notes;
 end if;
 update public.free_wishlists set revision=revision+1 where id=w.id;
end $$;

create or replace function public.read_free_wishlist_image(media_id uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('path',m.path,'payment_qr',m.payment_method_id is not null)
 from public.free_wishlist_images m
 join public.free_wishlist_items i on i.id=m.item_id
 join public.free_wishlists w on w.id=i.wishlist_id
 where m.id=media_id and m.ready and public.free_wishlist_available(w.id)
 and ((m.payment_method_id is null and i.kind='item' and i.image_id=m.id)
 or (i.kind='cash' and exists(select 1 from public.free_wishlist_payment_methods p where p.id=m.payment_method_id and p.item_id=i.id and p.image_id=m.id)))
$$;

do $$ declare f record; begin
 for f in select p.oid::regprocedure signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname in
 ('free_wishlist_item_limit','active_wishlist_account','free_wishlist_available','create_free_wishlist','claim_free_wishlist','record_free_wishlist_deletion') loop
 execute format('revoke all on function %s from public,anon,authenticated',f.signature);
 execute format('grant execute on function %s to service_role',f.signature);
 end loop;
end $$;
