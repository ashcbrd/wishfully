-- One minimal default for new lists. Existing shared appearances are not rewritten.
alter table public.free_wishlists alter column cover set default 'minimal';

-- Both appearance overloads pass through this row-locked membership check.
-- Retaining an older exclusive design is no longer an exception for new saves.
create or replace function public.set_free_wishlist_appearance(credential text, expected_revision integer, palette text, cover_style text, gift_layout text)
returns void language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists;
begin
 if expected_revision is null or expected_revision < 1 then raise exception 'Revision required'; end if;
 w=public.lock_free_wishlist(credential,expected_revision);
 if w.owner_id is null and cover_style is distinct from 'minimal' then
  raise exception 'Free account required';
 end if;
 update public.free_wishlists set theme=palette, cover=cover_style, layout=gift_layout, revision=revision+1 where id=w.id;
end $$;
revoke all on function public.set_free_wishlist_appearance(text,integer,text,text,text) from public,anon,authenticated;
grant execute on function public.set_free_wishlist_appearance(text,integer,text,text,text) to service_role;
