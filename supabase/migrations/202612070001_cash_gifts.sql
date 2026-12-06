-- Cash gifts only publish creator-supplied payment details. No transfers are processed.
alter table public.free_wishlist_items add column kind text not null default 'item' check(kind in ('item','cash'));
alter table public.free_wishlist_items add constraint free_cash_fields check(kind='item' or (url='' and variant='' and quantity=1 and image_id is null));

create table public.free_wishlist_payment_methods (
 id uuid primary key,
 item_id uuid not null references public.free_wishlist_items on delete cascade,
 provider text not null check(length(btrim(provider)) between 1 and 60),
 recipient text not null check(length(btrim(recipient)) between 1 and 100),
 account text not null default '' check(length(account)<=100),
 image_id uuid references public.free_wishlist_images on delete set null,
 created_at timestamptz not null default now()
);
create index free_payment_methods_item on public.free_wishlist_payment_methods(item_id);
alter table public.free_wishlist_payment_methods enable row level security;
revoke all on public.free_wishlist_payment_methods from public,anon,authenticated;
grant all on public.free_wishlist_payment_methods to service_role;
alter table public.free_wishlist_images add column payment_method_id uuid references public.free_wishlist_payment_methods on delete set null;
create index free_images_payment_method on public.free_wishlist_images(payment_method_id);

create or replace function public.free_wishlist_view(wid uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',w.id,'slug',w.slug,'title',w.title,'message',w.message,'revision',w.revision,'expires_at',w.expires_at,
 'items',coalesce((select jsonb_agg(jsonb_build_object(
 'id',i.id,'kind',i.kind,'name',i.name,'price',i.price,'quantity',i.quantity,'variant',i.variant,'url',i.url,'description',i.description,'notes',i.notes,'image_id',i.image_id,
 'payment_methods',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'provider',p.provider,'recipient',p.recipient,'account',p.account,'image_id',p.image_id) order by p.created_at,p.id)
 from public.free_wishlist_payment_methods p where p.item_id=i.id),'[]'::jsonb)
 ) order by i.created_at,i.id) from public.free_wishlist_items i where i.wishlist_id=w.id),'[]'::jsonb))
 from public.free_wishlists w where w.id=wid and w.expires_at>now() and w.blocked_at is null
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
  if parent is null and (select count(*) from public.free_wishlist_items where wishlist_id=w.id)>=30 then raise exception 'Gift limit reached'; end if;
  insert into public.free_wishlist_items(id,wishlist_id,kind,name,price,quantity,variant,url,description,notes)
  values(gift,w.id,new_kind,patch->>'name',(patch->>'price')::integer,(patch->>'quantity')::integer,patch->>'variant',patch->>'url',patch->>'description',patch->>'notes')
  on conflict(id) do update set name=excluded.name,price=excluded.price,quantity=excluded.quantity,variant=excluded.variant,url=excluded.url,description=excluded.description,notes=excluded.notes;
 end if;
 update public.free_wishlists set revision=revision+1 where id=w.id;
end $$;

create function public.write_free_wishlist_payment_method(credential text,expected_revision integer,gift uuid,method uuid,patch jsonb,remove_method boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists; parent uuid;
begin
 w=public.lock_free_wishlist(credential,expected_revision);
 if not exists(select 1 from public.free_wishlist_items where id=gift and wishlist_id=w.id and kind='cash') then raise exception 'Unavailable'; end if;
 select item_id into parent from public.free_wishlist_payment_methods where id=method;
 if parent is not null and parent<>gift then raise exception 'Unavailable'; end if;
 if remove_method then
  if parent is null then raise exception 'Unavailable'; end if;
  -- Preserve manifests until object deletion succeeds, including pending uploads.
  update public.free_wishlist_images set item_id=null where payment_method_id=method;
  delete from public.free_wishlist_payment_methods where id=method;
 else
  if patch->>'visibility' is distinct from 'on' then raise exception 'Confirm public visibility'; end if;
  if parent is null and (select count(*) from public.free_wishlist_payment_methods where item_id=gift)>=3 then raise exception 'Payment method limit'; end if;
  insert into public.free_wishlist_payment_methods(id,item_id,provider,recipient,account)
  values(method,gift,patch->>'provider',patch->>'recipient',coalesce(patch->>'account',''))
  on conflict(id) do update set provider=excluded.provider,recipient=excluded.recipient,account=excluded.account;
 end if;
 update public.free_wishlists set revision=revision+1 where id=w.id;
end $$;

-- Reuse the existing upload transaction with explicit photo/QR ownership.
drop function public.reserve_free_wishlist_image(text,integer,uuid,text);
create function public.reserve_free_wishlist_image(credential text,expected_revision integer,gift uuid,media_path text,payment_method uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists; mid uuid;
begin
 w=public.lock_free_wishlist(credential,expected_revision);
 if not exists(select 1 from public.free_wishlist_items where id=gift and wishlist_id=w.id and kind=case when payment_method is null then 'item' else 'cash' end)
 or (payment_method is not null and not exists(select 1 from public.free_wishlist_payment_methods where id=payment_method and item_id=gift))
 or media_path !~ ('^'||w.id::text||'/[a-f0-9-]{36}\.webp$') then raise exception 'Unavailable'; end if;
 if (select count(*) from public.free_wishlist_images m join public.free_wishlist_items i on i.id=m.item_id where i.wishlist_id=w.id and not m.ready)>=3 then raise exception 'Upload limit'; end if;
 insert into public.free_wishlist_images(item_id,path,payment_method_id) values(gift,media_path,payment_method) returning id into mid;
 return mid;
end $$;

drop function public.finish_free_wishlist_image(text,integer,uuid,uuid);
create function public.finish_free_wishlist_image(credential text,expected_revision integer,gift uuid,media_id uuid,payment_method uuid default null)
returns void language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists; previous uuid;
begin
 w=public.lock_free_wishlist(credential,expected_revision);
 if not exists(select 1 from public.free_wishlist_items where id=gift and wishlist_id=w.id and kind=case when payment_method is null then 'item' else 'cash' end) then raise exception 'Unavailable'; end if;
 if payment_method is null then
  select image_id into previous from public.free_wishlist_items where id=gift;
 else
  select image_id into previous from public.free_wishlist_payment_methods where id=payment_method and item_id=gift;
  if not found then raise exception 'Unavailable'; end if;
 end if;
 if media_id is not null then
  update public.free_wishlist_images set ready=true where id=media_id and item_id=gift and payment_method_id is not distinct from payment_method and not ready;
  if not found then raise exception 'Unavailable'; end if;
 end if;
 if payment_method is null then
  update public.free_wishlist_items set image_id=media_id where id=gift;
 else
  update public.free_wishlist_payment_methods set image_id=media_id where id=payment_method;
 end if;
 update public.free_wishlist_images set item_id=null where id=previous and id is distinct from media_id;
 update public.free_wishlists set revision=revision+1 where id=w.id;
end $$;

create function public.read_free_wishlist_image(media_id uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('path',m.path,'payment_qr',m.payment_method_id is not null)
 from public.free_wishlist_images m
 join public.free_wishlist_items i on i.id=m.item_id
 join public.free_wishlists w on w.id=i.wishlist_id
 where m.id=media_id and m.ready and w.expires_at>now() and w.blocked_at is null
 and ((m.payment_method_id is null and i.kind='item' and i.image_id=m.id)
 or (i.kind='cash' and exists(select 1 from public.free_wishlist_payment_methods p where p.id=m.payment_method_id and p.item_id=i.id and p.image_id=m.id)))
$$;

do $$ declare f record; begin
 for f in select p.oid::regprocedure signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in
 ('write_free_wishlist_payment_method','reserve_free_wishlist_image','finish_free_wishlist_image','read_free_wishlist_image') loop
 execute format('revoke all on function %s from public,anon,authenticated',f.signature);
 execute format('grant execute on function %s to service_role',f.signature);
 end loop;
end $$;
