do $$ declare body text;begin select pg_get_functiondef('public.confirm_payment(uuid,text,timestamptz,integer)'::regprocedure) into body;body=replace(body,'until_at=paid+interval ''12 months''','until_at=((paid at time zone ''Asia/Manila'')+interval ''12 months'') at time zone ''Asia/Manila''');execute body;end $$;
-- Explicit deletion must freeze new media and membership changes through their
-- existing can_manage checks; future cleanup cannot extend a deleted account.
create function public.cleanup_metrics() returns void language sql security definer set search_path='' as $$delete from public.daily_metrics where day<current_date-365$$;
revoke all on function public.cleanup_metrics() from public,anon,authenticated;grant execute on function public.cleanup_metrics() to service_role;
