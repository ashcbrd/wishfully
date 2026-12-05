create or replace function public.can_manage(eid uuid) returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from public.events e where e.id=eid and e.deleted_at is null and (e.expires_at is null or e.expires_at+interval '30 days'>now()) and (e.owner_id=auth.uid() or (e.premium_until>now() and exists(select 1 from public.event_members m where m.event_id=e.id and m.user_id=auth.uid()))))
$$;
drop policy event_owner_read on public.events;
create policy event_owner_read on public.events for select to authenticated using(deleted_at is null and (expires_at is null or expires_at+interval '30 days'>now()) and (owner_id=auth.uid() or public.can_manage(id)));
