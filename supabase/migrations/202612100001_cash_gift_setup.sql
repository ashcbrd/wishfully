-- Reuse the existing locked writes in one transaction. A rejected payment
-- method rolls back the gift as well, including its revision and quota use.
create or replace function public.write_free_wishlist_cash_gift(
  credential text, expected_revision integer, gift uuid, patch jsonb,
  method uuid, payment jsonb
) returns void language plpgsql security definer set search_path='' as $$
begin
  if expected_revision is null or expected_revision < 1 or patch->>'kind' is distinct from 'cash' or method is null or payment is null then
    raise exception 'Unavailable';
  end if;
  perform public.write_free_wishlist_item(credential,expected_revision,gift,patch,false);
  perform public.write_free_wishlist_payment_method(credential,expected_revision+1,gift,method,payment,false);
end $$;
revoke all on function public.write_free_wishlist_cash_gift(text,integer,uuid,jsonb,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.write_free_wishlist_cash_gift(text,integer,uuid,jsonb,uuid,jsonb) to service_role;
