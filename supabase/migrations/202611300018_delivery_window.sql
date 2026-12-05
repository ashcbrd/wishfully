alter table public.outbox add column first_attempt_at timestamptz;
update public.outbox set first_attempt_at=coalesce(lease_until-interval '5 minutes',created_at) where attempts>0;
create or replace function public.claim_outbox(batch_size integer) returns setof public.outbox language sql security definer set search_path='' as $$
update public.outbox set status='sending',attempts=attempts+1,first_attempt_at=coalesce(first_attempt_at,now()),lease_until=now()+interval '5 minutes' where id in (select id from public.outbox where due_at<=now() and attempts<5 and (status='pending' or (status='sending' and lease_until<now())) order by due_at for update skip locked limit least(batch_size,50)) returning *
$$;
