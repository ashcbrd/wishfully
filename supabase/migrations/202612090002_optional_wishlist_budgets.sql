-- Standalone wishlists may suggest a gift without specifying a budget.
-- Keep existing amounts, integer bounds, RLS and service-only RPCs intact.
-- A null amount is distinct from an explicitly entered zero.
alter table public.free_wishlist_items alter column price drop not null;
comment on column public.free_wishlist_items.price is
 'Optional gift budget or cash savings goal in centavos. NULL means unspecified.';
