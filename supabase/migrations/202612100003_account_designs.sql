-- Account membership is checked under the same row lock as appearance writes.
-- Existing anonymous designs remain visible and can retain their color/layout.
create or replace function public.set_free_wishlist_appearance(credential text, expected_revision integer, palette text, cover_style text, gift_layout text)
returns void language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists;
begin
 if expected_revision is null or expected_revision < 1 then raise exception 'Revision required'; end if;
 w=public.lock_free_wishlist(credential,expected_revision);
 if w.owner_id is null and cover_style not in ('gifts','hearts','minimal') and cover_style is distinct from w.cover then
  raise exception 'Free account required';
 end if;
 update public.free_wishlists set theme=palette, cover=cover_style, layout=gift_layout, revision=revision+1 where id=w.id;
end $$;
revoke all on function public.set_free_wishlist_appearance(text,integer,text,text,text) from public,anon,authenticated;
grant execute on function public.set_free_wishlist_appearance(text,integer,text,text,text) to service_role;
