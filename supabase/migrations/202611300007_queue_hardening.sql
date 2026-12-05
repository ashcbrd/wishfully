alter table public.outbox add column sent_at timestamptz;
do $$ declare body text;begin
select pg_get_functiondef('public.cleanup_expired()'::regprocedure) into body;
body=replace(body,'(status=''sent'' and created_at<now()-interval ''7 days'') or created_at<now()-interval ''30 days''','(status=''sent'' and sent_at<now()-interval ''7 days'') or due_at<now()-interval ''30 days''');execute body;
select pg_get_functiondef('public.create_household(uuid,text,integer,text)'::regprocedure) into body;
body=replace(body,'declare result uuid;begin','declare result uuid;begin perform 1 from public.events where id=eid for update;');execute body;
end $$;
