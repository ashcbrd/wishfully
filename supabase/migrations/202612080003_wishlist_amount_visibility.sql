-- Public amount visibility is enforced in the database projection, not CSS.
alter table public.free_wishlists
 add column show_prices boolean not null default true,
 add column show_goals boolean not null default true;

-- Retain the five-argument setter for old deployments; it cannot change visibility.
create function public.set_free_wishlist_appearance(credential text, expected_revision integer, palette text, cover_style text, gift_layout text, display_prices boolean, display_goals boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 -- The existing setter authorizes and holds the row lock for this transaction.
 perform public.set_free_wishlist_appearance(credential,expected_revision,palette,cover_style,gift_layout);
 update public.free_wishlists set show_prices=display_prices,show_goals=display_goals where management_hash=credential;
end $$;
revoke all on function public.set_free_wishlist_appearance(text,integer,text,text,text,boolean,boolean) from public,anon,authenticated;
grant execute on function public.set_free_wishlist_appearance(text,integer,text,text,text,boolean,boolean) to service_role;

create or replace function public.free_wishlist_view(wid uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',w.id,'slug',w.slug,'title',w.title,'theme',w.theme,'cover',w.cover,'layout',w.layout,'show_prices',w.show_prices,'show_goals',w.show_goals,'message',w.message,'revision',w.revision,'expires_at',w.expires_at,
 'items',coalesce((select jsonb_agg(jsonb_build_object(
 'id',i.id,'kind',i.kind,'name',i.name,'price',i.price,'quantity',i.quantity,'variant',i.variant,'url',i.url,'description',i.description,'notes',i.notes,'image_id',i.image_id,
 'payment_methods',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'provider',p.provider,'recipient',p.recipient,'account',p.account,'image_id',p.image_id) order by p.created_at,p.id)
 from public.free_wishlist_payment_methods p where p.item_id=i.id),'[]'::jsonb)
 ) order by i.created_at,i.id) from public.free_wishlist_items i where i.wishlist_id=w.id),'[]'::jsonb))
 from public.free_wishlists w where w.id=wid and public.free_wishlist_available(w.id)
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
 from (select public.free_wishlist_view(id) as document from public.free_wishlists where slug=public_slug) as visible
 where document is not null
$$;
