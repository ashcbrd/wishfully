create function public.guard_event_updates() returns trigger language plpgsql security definer set search_path='' as $$
begin
if new.template='celebration-v1' and not coalesce(new.premium_until>now(),false) and old.template is distinct from new.template then raise exception 'Premium template required';end if;
if exists(select 1 from jsonb_array_elements(new.custom_questions) q where jsonb_typeof(q)<>'string' or length(q#>>'{}') not between 1 and 300) then raise exception 'Invalid questions';end if;
return new;end $$;
create trigger event_update_guards before update on public.events for each row execute function public.guard_event_updates();
revoke all on function public.guard_event_updates() from public,anon,authenticated;
do $$ declare body text;begin select pg_get_functiondef('public.cleanup_expired()'::regprocedure) into body;body=replace(body,'first_published_at is null and created_at+interval ''90 days''<=now()','first_published_at is null and premium_until is null and created_at+interval ''90 days''<=now()');execute body;end $$;
