alter table public.rsvps add column seating_review boolean not null default false;
grant select(seating_review) on public.rsvps to authenticated;
alter table public.reservations add column canceled_at timestamptz;
create function public.reservation_cancel_time() returns trigger language plpgsql security definer set search_path='' as $$begin if new.status='canceled' and old.status<>'canceled' then new.canceled_at=now();end if;return new;end $$;
create trigger reservation_cancel_time before update on public.reservations for each row execute function public.reservation_cancel_time();
drop trigger rsvp_seat_update on public.rsvps;
create or replace function public.clear_changed_seats() returns trigger language plpgsql security definer set search_path='' as $$
begin if old.members is distinct from new.members or old.attending is distinct from new.attending then if exists(select 1 from public.seats where rsvp_id=new.id) then new.seating_review=true;end if;delete from public.seats where rsvp_id=new.id;end if;return new;end $$;
create trigger rsvp_seat_update before update on public.rsvps for each row execute function public.clear_changed_seats();
alter table public.events add column layout_revision integer not null default 1;
create function public.save_layout(eid uuid,expected_revision integer,positions jsonb) returns void language plpgsql security definer set search_path='' as $$
declare entry jsonb;begin perform 1 from public.events where id=eid and layout_revision=expected_revision for update;if not found or not public.premium_manage(eid) or jsonb_typeof(positions)<>'array' or jsonb_array_length(positions)>100 then raise exception 'Conflict or unavailable';end if;
for entry in select * from jsonb_array_elements(positions) loop
if (entry->>'x')::integer not between 0 and 900 or (entry->>'y')::integer not between 0 and 850 then raise exception 'Invalid coordinates';end if;
update public.event_tables set x=(entry->>'x')::integer,y=(entry->>'y')::integer where id=(entry->>'id')::uuid and event_id=eid;if not found then raise exception 'Invalid table';end if;
end loop;update public.events set layout_revision=layout_revision+1 where id=eid;end $$;
create function public.bump_layout_revision() returns trigger language plpgsql security definer set search_path='' as $$begin update public.events set layout_revision=layout_revision+1 where id=coalesce(new.event_id,old.event_id);return coalesce(new,old);end $$;
create trigger table_layout_revision after insert or update or delete on public.event_tables for each row execute function public.bump_layout_revision();
revoke all on function public.reservation_cancel_time(),public.bump_layout_revision(),public.save_layout(uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.save_layout(uuid,integer,jsonb) to authenticated;
alter table public.payments add column plan_version text not null default 'premium-event-v1',add column terms_version text not null default 'draft-terms-v1';
