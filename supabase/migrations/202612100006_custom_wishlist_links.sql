-- One stable, account-owned vanity link per wishlist. Retain retired names so
-- previously shared links cannot be taken over after deletion or expiry.
create function public.valid_wishlist_link(value text)
returns boolean language sql immutable set search_path='' as $$
 select coalesce(char_length(value) between 3 and 30
 and value ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$'
 and value <> all(array['account','admin','api','auth','dashboard','events','fonts','go','guides','i','login','manage','new','payments','privacy','recover','reservations','respond','share-image','w','wishlist','wishlists','about','blog','contact','help','support','terms','settings','signup','signin','signout','logout','register','pricing','premium','status','security','legal','www','wishfully','assets','images','static','favicon','robots','sitemap','manifest','health','verify','oauth','callback','billing','checkout','download','invite','invitations']::text[]),false)
$$;

create table public.free_wishlist_links (
 slug text primary key check(public.valid_wishlist_link(slug)),
 wishlist_id uuid unique references public.free_wishlists(id) on delete set null,
 created_at timestamptz not null default now()
);
alter table public.free_wishlist_links enable row level security;
revoke all on public.free_wishlist_links from public,anon,authenticated;
grant all on public.free_wishlist_links to service_role;

create function public.claim_free_wishlist_link(wid uuid,account_owner uuid,expected_revision integer,link_slug text)
returns text language plpgsql security definer set search_path='' as $$
declare w public.free_wishlists; existing text; claimed text;
begin
 if not public.valid_wishlist_link(link_slug) then return 'invalid'; end if;
 if account_owner is null or not public.active_wishlist_account(account_owner) then return 'unavailable'; end if;
 select * into w from public.free_wishlists where id=wid for update;
 if w.id is null or w.owner_id is distinct from account_owner or not public.free_wishlist_available(w.id)
 then return 'unavailable'; end if;
 select slug into existing from public.free_wishlist_links where wishlist_id=w.id;
 if existing=link_slug then return 'saved'; end if;
 if existing is not null then return 'locked'; end if;
 if expected_revision is null or expected_revision<1 or expected_revision<>w.revision then return 'stale'; end if;
 insert into public.free_wishlist_links(slug,wishlist_id) values(link_slug,w.id)
 on conflict(slug) do nothing returning slug into claimed;
 if claimed is null then return 'taken'; end if;
 update public.free_wishlists set revision=revision+1 where id=w.id;
 return 'saved';
end $$;

-- Extend the existing projection without duplicating its media, amount, expiry
-- or moderation rules. Both old and new public URLs use read_free_wishlist.
do $$
declare body text;
begin
 select pg_get_functiondef('public.free_wishlist_view(uuid)'::regprocedure) into body;
 if strpos(body,'''slug'',w.slug,')=0 then raise exception 'Unexpected wishlist projection'; end if;
 execute replace(body,'''slug'',w.slug,','''slug'',w.slug,''custom_slug'',(select l.slug from public.free_wishlist_links l where l.wishlist_id=w.id),');
end $$;

create function public.read_free_wishlist_link(link_slug text)
returns jsonb language sql stable security definer set search_path='' as $$
 select public.read_free_wishlist(w.slug)
 from public.free_wishlist_links l join public.free_wishlists w on w.id=l.wishlist_id
 where l.slug=link_slug and w.owner_id is not null
$$;

revoke all on function public.valid_wishlist_link(text),public.claim_free_wishlist_link(uuid,uuid,integer,text),public.read_free_wishlist_link(text) from public,anon,authenticated;
grant execute on function public.valid_wishlist_link(text),public.claim_free_wishlist_link(uuid,uuid,integer,text),public.read_free_wishlist_link(text) to service_role;
