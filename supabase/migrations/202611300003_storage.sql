-- Storage schema exists in Supabase; isolated PostgreSQL verification skips this provider setup.
do $$ begin if to_regclass('storage.buckets') is not null then
 insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('event-media','event-media',false,5242880,array['image/webp']) on conflict(id) do nothing;
end if;end $$;
