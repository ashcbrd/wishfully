-- Optional cash-gift categories preserve existing clients and locked writes.
alter table public.free_wishlist_items add column category text not null default 'general'
 check (category in ('general','birthday','christmas','wedding','anniversary','baby-shower','new-baby','baptism','graduation','housewarming','mothers-day','fathers-day','valentines','celebration','just-because','travel','honeymoon','home','education','gadget','baby-essentials','medical','pet-care','donation','community','personal-goal','savings','other'));
do $$
declare body text; original text;
begin
 select pg_get_functiondef('public.write_free_wishlist_item(text,integer,uuid,jsonb,boolean)'::regprocedure) into body;
 original=body;
 body=replace(body,'url,description,notes)','url,description,notes,category)');
 body=replace(body,'patch->>''notes'')','patch->>''notes'',coalesce(patch->>''category'',''general''))');
 body=replace(body,'notes=excluded.notes;','notes=excluded.notes,category=excluded.category;');
 if body=original or strpos(body,'category=excluded.category')=0 then raise exception 'Unexpected gift write'; end if;
 execute body;
 select pg_get_functiondef('public.free_wishlist_view(uuid)'::regprocedure) into body;
 if strpos(body,'''kind'',i.kind,')=0 then raise exception 'Unexpected gift projection'; end if;
 execute replace(body,'''kind'',i.kind,','''kind'',i.kind,''category'',i.category,');
end $$;
