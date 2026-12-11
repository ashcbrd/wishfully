-- Public display names are optional and separate from account identity/custom URLs.
alter table public.free_wishlists
 add column display_name text not null default '' check(char_length(display_name)<=40),
 add column source_slug text check(source_slug ~ '^[a-f0-9]{36}$');
-- Defaults preserve existing application calls during rollout.
drop function public.create_free_wishlist(text,text,text,text,uuid,boolean);
create function public.create_free_wishlist(public_slug text,credential text,list_title text,list_message text,account_owner uuid default null,start_as_draft boolean default false,list_display_name text default '',return_source_slug text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if account_owner is not null and not public.active_wishlist_account(account_owner) then raise exception 'Account unavailable'; end if;
 if exists(select 1 from public.free_wishlist_tombstones where slug=public_slug) then raise exception 'Unavailable'; end if;
 insert into public.free_wishlists(slug,management_hash,title,message,owner_id,published_at,display_name,source_slug)
 values(public_slug,credential,list_title,list_message,account_owner,case when start_as_draft then null else now() end,btrim(list_display_name),case when exists(select 1 from public.free_wishlists source where source.slug=return_source_slug and public.free_wishlist_publicly_available(source.id)) then return_source_slug else null end)
 on conflict(management_hash) do nothing returning id into result;
 if result is null then
  select id into result from public.free_wishlists where management_hash=credential and slug=public_slug
  and owner_id is not distinct from account_owner and public.free_wishlist_available(id);
 end if;
 if result is null then raise exception 'Unavailable'; end if;
 return result;
end $$;

drop function public.edit_free_wishlist(text,integer,text,text);
create function public.edit_free_wishlist(credential text,expected_revision integer,list_title text,list_message text,list_display_name text default null)
returns void language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists;
begin
 w=public.lock_free_wishlist(credential,expected_revision);
 update public.free_wishlists set title=list_title,message=list_message,
 display_name=coalesce(btrim(list_display_name),display_name),revision=revision+1 where id=w.id;
end $$;
do $$
declare body text;
begin
 select pg_get_functiondef('public.free_wishlist_view(uuid)'::regprocedure) into body;
 if strpos(body,'''title'',w.title,')=0 then raise exception 'Unexpected wishlist projection'; end if;
 execute replace(body,'''title'',w.title,','''title'',w.title,''display_name'',w.display_name,');
 select pg_get_functiondef('public.read_owned_free_wishlist(text)'::regprocedure) into body;
 if strpos(body,'''published_at'',w.published_at,')=0 then raise exception 'Unexpected owner projection'; end if;
 execute replace(body,'''published_at'',w.published_at,','''published_at'',w.published_at,''source_slug'',w.source_slug,');
end $$;
revoke all on function public.create_free_wishlist(text,text,text,text,uuid,boolean,text,text) from public,anon,authenticated;
revoke all on function public.edit_free_wishlist(text,integer,text,text,text) from public,anon,authenticated;
grant execute on function public.create_free_wishlist(text,text,text,text,uuid,boolean,text,text) to service_role;
grant execute on function public.edit_free_wishlist(text,integer,text,text,text) to service_role;
