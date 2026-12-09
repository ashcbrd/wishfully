-- Persist only a bounded palette ID. Never store or execute client-supplied CSS.
alter table public.free_wishlists add column theme text not null default 'wishfully'
 check (theme in ('wishfully','ocean','sage','lilac','sunshine','clay'));

create function public.set_free_wishlist_theme(credential text, expected_revision integer, palette text)
returns void language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists;
begin
 if expected_revision is null or expected_revision < 1 then raise exception 'Revision required'; end if;
 w=public.lock_free_wishlist(credential,expected_revision);
 update public.free_wishlists set theme=palette, revision=revision+1 where id=w.id;
end $$;
revoke all on function public.set_free_wishlist_theme(text,integer,text) from public,anon,authenticated;
grant execute on function public.set_free_wishlist_theme(text,integer,text) to service_role;

create or replace function public.free_wishlist_view(wid uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',w.id,'slug',w.slug,'title',w.title,'theme',w.theme,'message',w.message,'revision',w.revision,'expires_at',w.expires_at,
 'items',coalesce((select jsonb_agg(jsonb_build_object(
 'id',i.id,'kind',i.kind,'name',i.name,'price',i.price,'quantity',i.quantity,'variant',i.variant,'url',i.url,'description',i.description,'notes',i.notes,'image_id',i.image_id,
 'payment_methods',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'provider',p.provider,'recipient',p.recipient,'account',p.account,'image_id',p.image_id) order by p.created_at,p.id)
 from public.free_wishlist_payment_methods p where p.item_id=i.id),'[]'::jsonb)
 ) order by i.created_at,i.id) from public.free_wishlist_items i where i.wishlist_id=w.id),'[]'::jsonb))
 from public.free_wishlists w where w.id=wid and public.free_wishlist_available(w.id)
$$;

