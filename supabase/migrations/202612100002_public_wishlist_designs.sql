-- Expand the bounded choice only. Existing IDs, defaults, authorization,
-- revision checks, amount privacy and expiration remain unchanged.
alter table public.free_wishlists
  drop constraint free_wishlists_cover_check,
  add constraint free_wishlists_cover_check
    check (cover in ('gifts','hearts','minimal','keepsake','journal','evening'));
