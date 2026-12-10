-- New gifts append after the saved order. Existing gifts retain their original order.
alter table public.free_wishlist_items add column sort_position integer not null default 2147483647 check (sort_position >= 0);
with ordered as (
 select id, row_number() over (partition by wishlist_id order by created_at,id)-1 as position
 from public.free_wishlist_items
)
update public.free_wishlist_items i set sort_position=o.position from ordered o where i.id=o.id;

-- Keep the projection's fields and privacy filters unchanged; order its gift array.
do $$
declare body text;
begin
 select pg_get_functiondef('public.free_wishlist_view(uuid)'::regprocedure) into body;
 if strpos(body,') order by i.created_at,i.id)')=0 then raise exception 'Unexpected wishlist projection'; end if;
 execute replace(body,') order by i.created_at,i.id)',') order by i.sort_position,i.created_at,i.id)');
end $$;

create function public.reorder_free_wishlist_items(credential text, expected_revision integer, gift_ids uuid[])
returns void language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists; item_count integer;
begin
 if expected_revision is null or expected_revision<1 then raise exception 'Revision required'; end if;
 w=public.lock_free_wishlist(credential,expected_revision);
 select count(*) into item_count from public.free_wishlist_items where wishlist_id=w.id;
 if gift_ids is null or cardinality(gift_ids)<>item_count or item_count<1
   or array_ndims(gift_ids)<>1 or array_position(gift_ids,null) is not null
   or (select count(distinct id) from unnest(gift_ids) as ids(id))<>item_count
   or exists(select 1 from unnest(gift_ids) as ids(id) where not exists(
     select 1 from public.free_wishlist_items i where i.id=ids.id and i.wishlist_id=w.id))
 then raise exception 'Invalid gift order'; end if;
 update public.free_wishlist_items i set sort_position=ids.position-1
 from unnest(gift_ids) with ordinality as ids(id,position)
 where i.id=ids.id and i.wishlist_id=w.id;
 update public.free_wishlists set revision=revision+1 where id=w.id;
end $$;
revoke all on function public.reorder_free_wishlist_items(text,integer,uuid[]) from public,anon,authenticated;
grant execute on function public.reorder_free_wishlist_items(text,integer,uuid[]) to service_role;
