begin;
do $$
declare host uuid=gen_random_uuid(); friend uuid; old_user uuid=gen_random_uuid(); code text; w uuid; visited timestamptz; other uuid=gen_random_uuid();
begin
 insert into auth.users(id,email,email_confirmed_at,created_at) values(host,host||'@example.test',now(),now()-interval '1 day'),(old_user,old_user||'@example.test',now(),now()-interval '1 day'),(other,other||'@example.test',now(),now()-interval '1 day');
 code=public.personal_wishlist_invite(host);
 if code<>public.personal_wishlist_invite(host) then raise exception 'Invite not stable'; end if;
 visited=clock_timestamp();
 perform public.accept_wishlist_invite(old_user,code,visited);
 perform public.accept_wishlist_invite(host,code,visited);
 if exists(select 1 from public.wishlist_invite_attributions where invitee in (old_user,host)) then raise exception 'Existing/self invite accepted'; end if;
 for n in 1..3 loop
  visited=clock_timestamp();friend=gen_random_uuid();
  insert into auth.users(id,email,email_confirmed_at,created_at) values(friend,friend||'@example.test',now(),clock_timestamp());
  perform public.accept_wishlist_invite(friend,code,now()-interval '31 days');
  perform public.accept_wishlist_invite(friend,code,now()+interval '1 day');
  perform public.accept_wishlist_invite(friend,repeat('a',36),visited);
  if exists(select 1 from public.wishlist_invite_attributions where invitee=friend) then raise exception 'Invalid invite accepted'; end if;
  perform public.accept_wishlist_invite(friend,code,visited);
  perform public.accept_wishlist_invite(friend,public.personal_wishlist_invite(other),visited);
  if (select referrer from public.wishlist_invite_attributions where invitee=friend) is distinct from host then raise exception 'Attribution missing/overwritten'; end if;
  w=public.create_free_wishlist(encode(gen_random_bytes(18),'hex'),encode(gen_random_bytes(32),'hex'),'Personal invite','',friend,true);
  if public.wishlist_referral_count(host)<>n-1 then raise exception 'Draft counted';end if;
  insert into public.free_wishlist_items(id,wishlist_id,name,kind,quantity) values(gen_random_uuid(),w,'Gift','item',1);
  update public.free_wishlists set published_at=clock_timestamp() where id=w;
  update public.free_wishlists set published_at=clock_timestamp() where id=w;
  if public.wishlist_referral_count(host)<>n then raise exception 'Invite credit/retry failed';end if;
 end loop;
 if not exists(select 1 from public.wishlist_design_rewards where account_owner=host) then raise exception 'Reward missing';end if;
 if has_function_privilege('authenticated','public.accept_wishlist_invite(uuid,text,timestamptz)','execute') or has_table_privilege('anon','public.wishlist_invite_links','select') then raise exception 'Client access allowed'; end if;
 raise notice 'PASS: personal links, qualification, new accounts only, invalid/expired/self rejection, immutable attribution, retry deduplication, 3-referral reward, private privileges';
end $$;
rollback;
