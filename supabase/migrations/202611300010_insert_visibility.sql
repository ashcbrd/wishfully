-- INSERT ... RETURNING must authorize the newly inserted row directly; a stable
-- helper SELECT cannot see that row within the statement snapshot.
drop policy event_owner_read on public.events;
create policy event_owner_read on public.events for select to authenticated using(deleted_at is null and (owner_id=auth.uid() or public.can_manage(id)));
