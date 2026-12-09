-- Linking a wishlist changes its revision and removes anonymous editing rights.
-- A delete authorized just before that transition must not commit afterwards.
drop function public.delete_free_wishlist(text);
create function public.delete_free_wishlist(credential text, expected_revision integer)
returns void language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists;
begin
 if expected_revision is null or expected_revision < 1 then raise exception 'Revision required'; end if;
 w=public.lock_free_wishlist(credential,expected_revision);
 -- The existing deletion trigger writes the tombstone, including cascades.
 delete from public.free_wishlists where id=w.id;
end $$;
revoke all on function public.delete_free_wishlist(text,integer) from public,anon,authenticated;
grant execute on function public.delete_free_wishlist(text,integer) to service_role;
