create function public.begin_checkout(eid uuid,buyer uuid,price integer) returns table(id uuid,amount integer) language plpgsql security definer set search_path='' as $$
declare e public.events;begin select * into e from public.events where events.id=eid for update;
if e.id is null or e.owner_id<>buyer or e.deleted_at is not null or e.status='canceled' or e.premium_until>now() or (e.expires_at is not null and e.expires_at+interval '30 days'<=now()) or price<>29900 then raise exception 'Unavailable';end if;
-- Check committed pending state before the unique index, avoiding a wait cycle
-- with a settlement that already holds its payment row and awaits this event.
if exists(select 1 from public.payments p where p.event_id=eid and p.status in ('pending','creating')) then raise exception 'Payment pending; reconcile first';end if;
return query insert into public.payments as p(event_id,owner_id,amount,status) values(eid,buyer,price,'creating') returning p.id,p.amount;
end $$;
revoke all on function public.begin_checkout(uuid,uuid,integer) from public,anon,authenticated;grant execute on function public.begin_checkout(uuid,uuid,integer) to service_role;
create or replace function public.reverse_payment(pid uuid) returns void language plpgsql security definer set search_path='' as $$
declare p public.payments;begin select * into p from public.payments where id=pid for update;if p.id is null then raise exception 'Unavailable';end if;update public.payments set status='review',verified_at=now() where id=pid;update public.events set premium_until=null,expires_at=case when first_published_at is null then null else greatest(first_published_at+interval '30 days',now()) end,revision=revision+1 where id=p.event_id;insert into public.audit(action,resource) values('payment_reversal_review',p.event_id);end $$;
