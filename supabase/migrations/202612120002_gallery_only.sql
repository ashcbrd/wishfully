-- Gallery is the only current wishlist presentation. Retain old RPC signatures
-- for already-open clients during rollout; their layout argument cannot enable List.
update public.free_wishlists set layout='gallery' where layout<>'gallery';
alter table public.free_wishlists drop constraint free_wishlists_layout_check;
alter table public.free_wishlists add constraint free_wishlists_layout_check check(layout='gallery');

do $$
declare body text;
begin
 select pg_get_functiondef('public.set_free_wishlist_appearance(text,integer,text,text,text)'::regprocedure) into body;
 if strpos(body,'layout=gift_layout')=0 then raise exception 'Unexpected appearance setter'; end if;
 body=replace(body,'layout=gift_layout','layout=''gallery''');
 body=replace(body,'w=public.lock_free_wishlist', 'if gift_layout not in (''gallery'',''list'') or gift_layout is null then raise exception ''Layout unavailable''; end if; w=public.lock_free_wishlist');
 execute body;
end $$;

-- Current clients have no layout field or argument.
create function public.set_free_wishlist_appearance(credential text, expected_revision integer, palette text, cover_style text, display_prices boolean, display_goals boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 perform public.set_free_wishlist_appearance(credential,expected_revision,palette,cover_style,'gallery',display_prices,display_goals);
end $$;
revoke all on function public.set_free_wishlist_appearance(text,integer,text,text,boolean,boolean) from public,anon,authenticated;
grant execute on function public.set_free_wishlist_appearance(text,integer,text,text,boolean,boolean) to service_role;
