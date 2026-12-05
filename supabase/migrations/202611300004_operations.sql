-- Client insert privileges are allowlists: entitlements and lifecycle clocks are server-owned.
revoke insert on public.events,public.items from authenticated;
grant insert(owner_id,slug,title,starts_at,location,message,motif,has_wishlist,minimum,maximum,draft_key) on public.events to authenticated;
grant insert(event_id,name,price,quantity,variant,url) on public.items to authenticated;
alter table public.events add constraint question_shape check(jsonb_typeof(custom_questions)='array' and jsonb_array_length(custom_questions)<=10 and pg_column_size(custom_questions)<8192);
alter table public.seats alter column table_id set not null,alter column rsvp_id set not null;
alter table public.payments add column redirect_url text,add column verified_at timestamptz;
create unique index one_open_payment on public.payments(event_id) where status in ('pending','creating');
create table public.tombstones(slug text primary key,deleted_at timestamptz not null default now());
alter table public.tombstones enable row level security;revoke all on public.tombstones from anon,authenticated;grant all on public.tombstones to service_role;
create function public.enforce_limits() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if TG_TABLE_NAME='events' then
 perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text,0));
 if (select count(*) from public.events where owner_id=new.owner_id)>=20 or exists(select 1 from public.tombstones where slug=new.slug) then raise exception 'Limit reached';end if;
 else
 perform 1 from public.events where id=new.event_id for update;
 if (select count(*) from public.items where event_id=new.event_id)>=100 then raise exception 'Limit reached';end if;
 end if;return new;
end $$;
create trigger event_limit before insert on public.events for each row execute function public.enforce_limits();
create trigger item_limit before insert on public.items for each row execute function public.enforce_limits();
create or replace function public.set_event_state(eid uuid,target text) returns void language plpgsql security definer set search_path='' as $$
begin
 if target not in ('published','unpublished','canceled') then raise exception 'Invalid state';end if;
 update public.events set status=target,revision=revision+1,first_published_at=case when target='published' then coalesce(first_published_at,now()) else first_published_at end,expires_at=case when target='published' then coalesce(expires_at,premium_until,now()+interval '30 days') else expires_at end where id=eid and owner_id=auth.uid() and deleted_at is null and status<>'canceled' and (expires_at is null or expires_at>now());
 if not found then raise exception 'Unavailable';end if;
end $$;
create function public.premium_manage(eid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public.can_manage(eid) and exists(select 1 from public.events where id=eid and premium_until>now() and status<>'canceled')
$$;
create function public.set_table(eid uuid,tid uuid,table_label text,seats_count integer,table_shape text,pos_x integer,pos_y integer) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.events where id=eid for update;
 if not public.premium_manage(eid) or length(table_label) not between 1 and 80 or abs(pos_x)>10000 or abs(pos_y)>10000 then raise exception 'Unavailable';end if;
 if tid is null then
 if (select count(*) from public.event_tables where event_id=eid)>=100 then raise exception 'Limit reached';end if;
 insert into public.event_tables(event_id,label,capacity,shape,x,y) values(eid,table_label,seats_count,table_shape,pos_x,pos_y);
 else
 perform 1 from public.event_tables where id=tid and event_id=eid for update;
 if not found or exists(select 1 from public.seats where table_id=tid and seat_number>seats_count) then raise exception 'Occupied seats exceed new capacity';end if;
 update public.event_tables set label=table_label,capacity=seats_count,shape=table_shape,x=pos_x,y=pos_y where id=tid and event_id=eid;
 end if;
end $$;
create function public.remove_table(tid uuid) returns void language plpgsql security definer set search_path='' as $$
begin delete from public.event_tables where id=tid and public.premium_manage(event_id);if not found then raise exception 'Unavailable';end if;end $$;
create function public.remove_seat(sid uuid) returns void language plpgsql security definer set search_path='' as $$
begin delete from public.seats s using public.event_tables t where s.id=sid and s.table_id=t.id and public.premium_manage(t.event_id);if not found then raise exception 'Unavailable';end if;end $$;
create or replace function public.assign_seat(tid uuid,rid uuid,member_no integer,seat_no integer) returns void language plpgsql security definer set search_path='' as $$
declare t public.event_tables;r public.rsvps;begin
 select * into t from public.event_tables where id=tid for update;
 if t.id is null or not public.premium_manage(t.event_id) then raise exception 'Premium required';end if;
 select * into r from public.rsvps where id=rid for update;
 if r.id is null or r.event_id<>t.event_id or not r.attending or member_no is null or seat_no is null or member_no<0 or member_no>=jsonb_array_length(r.members) or seat_no<1 or seat_no>t.capacity then raise exception 'Invalid assignment';end if;
 insert into public.seats(table_id,rsvp_id,member_index,seat_number) values(tid,rid,member_no,seat_no) on conflict(rsvp_id,member_index) do update set table_id=excluded.table_id,seat_number=excluded.seat_number;
end $$;
create function public.clear_changed_seats() returns trigger language plpgsql security definer set search_path='' as $$
begin if old.members is distinct from new.members or old.attending is distinct from new.attending then delete from public.seats where rsvp_id=new.id;end if;return new;end $$;
create trigger rsvp_seat_update after update on public.rsvps for each row execute function public.clear_changed_seats();
create function public.set_cohost(eid uuid,member_email text,remove_member boolean) returns void language plpgsql security definer set search_path='' as $$
declare uid uuid;begin
 perform 1 from public.events where id=eid and owner_id=auth.uid() and premium_until>now() and deleted_at is null for update;
 if not found then raise exception 'Owner Premium required';end if;
 select id into uid from auth.users where lower(email)=lower(trim(member_email));
 if uid is null or uid=auth.uid() then raise exception 'Account unavailable';end if;
 if remove_member then delete from public.event_members where event_id=eid and user_id=uid;
 else
 if (select count(*) from public.event_members where event_id=eid)>=5 then raise exception 'Limit reached';end if;
 insert into public.event_members values(eid,uid) on conflict do nothing;
 end if;
 insert into public.audit(actor,action,resource) values(auth.uid(),case when remove_member then 'cohost_removed' else 'cohost_added' end,eid);
end $$;
create function public.save_recovery(credential text,email_address text,ciphertext text) returns void language plpgsql security definer set search_path='' as $$
begin
 update public.reservations r set recovery_email=email_address,recovery_token_encrypted=ciphertext from public.items i,public.events e where r.token_hash=credential and r.item_id=i.id and i.event_id=e.id and e.expires_at+interval '30 days'>now();
 if not found then raise exception 'Unavailable';end if;
end $$;
create function public.rotate_reservation(credential text,replacement text) returns void language plpgsql security definer set search_path='' as $$
begin
 update public.reservations r set token_hash=replacement,recovery_email=null,recovery_token_encrypted=null from public.items i,public.events e where r.token_hash=credential and r.item_id=i.id and i.event_id=e.id and e.expires_at+interval '30 days'>now();
 if not found then raise exception 'Unavailable';end if;
end $$;
create function public.confirm_payment(pid uuid,provider text,paid timestamptz,expected_amount integer) returns boolean language plpgsql security definer set search_path='' as $$
declare p public.payments;e public.events;until_at timestamptz;begin
 select * into p from public.payments where id=pid for update;
 if p.id is null or p.provider_id<>provider or p.amount<>expected_amount or p.currency<>'PHP' then raise exception 'Mismatch';end if;
 if p.status='paid' then return true;end if;
 select * into e from public.events where id=p.event_id for update;
 if e.id is null or e.deleted_at is not null or e.status='canceled' or (e.expires_at is not null and e.expires_at+interval '30 days'<=now()) then update public.payments set status='review',verified_at=now() where id=pid;return false;end if;
 -- One event pass, not an account subscription. Repeated settlement cannot extend it.
 until_at=paid+interval '12 months';
 update public.events set premium_until=greatest(premium_until,until_at),expires_at=greatest(expires_at,until_at),revision=revision+1 where id=e.id;
 update public.payments set status='paid',paid_at=paid,verified_at=now() where id=pid;
 insert into public.audit(action,resource) values('premium_activated',e.id);return true;
end $$;
create function public.cleanup_expired() returns integer language plpgsql security definer set search_path='' as $$
declare e public.events;n integer=0;begin
 for e in select * from public.events where (deleted_at+interval '30 days'<=now()) or (expires_at+interval '30 days'<=now()) or (first_published_at is null and created_at+interval '90 days'<=now()) order by created_at limit 100 for update skip locked loop
 -- Row locks serialize deletion with payment settlement and publication.
 insert into public.tombstones(slug) values(e.slug) on conflict do nothing;
 delete from public.events where id=e.id;n=n+1;
 end loop;
 delete from public.rate_buckets where reset_at<now()-interval '1 day';
 delete from public.outbox where (status='sent' and created_at<now()-interval '7 days') or created_at<now()-interval '30 days';
 delete from public.reports where resolved and created_at<now()-interval '90 days';
 delete from public.audit where created_at<now()-interval '365 days';
 return n;
end $$;
-- Explicit privilege lists for every new function.
do $$ declare f record;begin for f in select p.oid::regprocedure signature,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('enforce_limits','premium_manage','set_table','remove_table','remove_seat','clear_changed_seats','set_cohost','save_recovery','rotate_reservation','confirm_payment','cleanup_expired') loop execute format('revoke all on function %s from public,anon,authenticated',f.signature);execute format('grant execute on function %s to service_role',f.signature);if f.proname in ('premium_manage','set_table','remove_table','remove_seat','set_cohost') then execute format('grant execute on function %s to authenticated',f.signature);end if;end loop;end $$;
create function public.moderate_report(report_id uuid,block_event boolean,actor_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare eid uuid;begin select event_id into eid from public.reports where id=report_id for update;if not found then return false;end if;if block_event then update public.events set status='canceled',revision=revision+1 where id=eid;end if;update public.reports set resolved=true where id=report_id;insert into public.audit(actor,action,resource) values(actor_id,case when block_event then 'abuse_canceled' else 'report_resolved' end,eid);return true;end $$;
revoke all on function public.moderate_report(uuid,boolean,uuid) from public,anon,authenticated;grant execute on function public.moderate_report(uuid,boolean,uuid) to service_role;
create function public.reverse_payment(pid uuid) returns void language plpgsql security definer set search_path='' as $$
declare p public.payments;begin select * into p from public.payments where id=pid for update;if p.id is null then raise exception 'Unavailable';end if;update public.payments set status='review',verified_at=now() where id=pid;update public.events set premium_until=null,expires_at=greatest(first_published_at+interval '30 days',now()),revision=revision+1 where id=p.event_id;insert into public.audit(action,resource) values('payment_reversal_review',p.event_id);end $$;
revoke all on function public.reverse_payment(uuid) from public,anon,authenticated;grant execute on function public.reverse_payment(uuid) to service_role;
