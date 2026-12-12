-- Disposable local database only. All fixture data is rolled back.
begin;
do $$
declare host uuid=gen_random_uuid(); newcomer uuid; third uuid; w uuid; source uuid; secret text; source_slug text=encode(gen_random_bytes(18),'hex'); ids uuid[]='{}'; denied boolean;
begin
 insert into auth.users(id,email,email_confirmed_at,created_at) values(host,host||'@example.test',now(),now()-interval '1 day');
 source=public.create_free_wishlist(source_slug,encode(gen_random_bytes(32),'hex'),'Referral source','',host,true);
 insert into public.free_wishlist_items(id,wishlist_id,name,kind,quantity) values(gen_random_uuid(),source,'Gift','item',1);
 update public.free_wishlists set published_at=now() where id=source;
 for n in 1..3 loop
  newcomer=gen_random_uuid();ids=array_append(ids,newcomer);
  insert into auth.users(id,email,email_confirmed_at,created_at) values(newcomer,newcomer||'@example.test',now(),clock_timestamp());
  secret=encode(gen_random_bytes(32),'hex');
  w=public.create_free_wishlist(encode(gen_random_bytes(18),'hex'),secret,'Invited list','',newcomer,true,'',source_slug);
  if public.wishlist_referral_count(host)<>n-1 then raise exception 'Draft counted';end if;
  insert into public.free_wishlist_items(id,wishlist_id,name,kind,quantity) values(gen_random_uuid(),w,'Gift','item',1);
  update public.free_wishlists set published_at=clock_timestamp() where id=w;
  update public.free_wishlists set published_at=clock_timestamp() where id=w;
  if public.wishlist_referral_count(host)<>n then raise exception 'Credit count/retry mismatch';end if;
  denied=false;
  begin update public.free_wishlists set cover='velvet' where id=w;exception when others then denied=true;end;
  if not denied then raise exception 'Unqualified owner selected referral design';end if;
  update public.free_wishlists set cover='christmas' where id=w;
  if n<3 then
   denied=false;begin update public.free_wishlists set cover='daydream' where id=source;exception when others then denied=true;end;
   if not denied then raise exception 'Early unlock';end if;
  end if;
 end loop;
 update public.free_wishlists set cover='velvet' where id=source;
 update public.free_wishlists set cover='daydream' where id=source;
 update public.free_wishlists set cover='conservatory' where id=source;
 delete from auth.users where id=ids[1];
 if public.wishlist_referral_count(host)<3 then raise exception 'Earned reward was revoked';end if;
 secret=encode(gen_random_bytes(32),'hex');
 w=public.create_free_wishlist(encode(gen_random_bytes(18),'hex'),secret,'Anonymous','',null,true);
 denied=false;begin update public.free_wishlists set cover='christmas' where id=w;exception when others then denied=true;end;
 if not denied then raise exception 'Anonymous seasonal access';end if;
 -- Existing accounts, self-referrals, empty publications and duplicate publishers do not qualify.
 w=public.create_free_wishlist(encode(gen_random_bytes(18),'hex'),encode(gen_random_bytes(32),'hex'),'Self','',host,true,'',source_slug);
 insert into public.free_wishlist_items(id,wishlist_id,name,kind,quantity) values(gen_random_uuid(),w,'Gift','item',1);
 update public.free_wishlists set published_at=now() where id=w;
 if exists(select 1 from public.wishlist_referrals where invitee=host) then raise exception 'Self referral';end if;
 if has_function_privilege('anon','public.wishlist_referral_count(uuid)','execute') then raise exception 'Public referral count exposed';end if;
 if has_table_privilege('authenticated','public.wishlist_referrals','insert') then raise exception 'Client can forge referrals';end if;
 raise notice 'PASS: publication qualification, 3-account unlock, retry deduplication, locked design enforcement, permanent reward, anonymous gate, self-referral and privileges';
end $$;
rollback;
