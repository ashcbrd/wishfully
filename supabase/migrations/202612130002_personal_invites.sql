-- Personal invite links are public opaque identifiers, never account credentials.
create table public.wishlist_invite_links (
 account_owner uuid primary key references auth.users(id) on delete cascade,
 code text not null unique default encode(extensions.gen_random_bytes(18),'hex'),
 created_at timestamptz not null default now()
);
create table public.wishlist_invite_attributions (
 invitee uuid primary key references auth.users(id) on delete cascade,
 referrer uuid not null references auth.users(id) on delete cascade,
 visited_at timestamptz not null,
 check (invitee <> referrer)
);
alter table public.wishlist_invite_links enable row level security;
alter table public.wishlist_invite_attributions enable row level security;
revoke all on public.wishlist_invite_links, public.wishlist_invite_attributions from anon, authenticated;
grant select on public.wishlist_invite_links to service_role;
create function public.personal_wishlist_invite(account_owner uuid) returns text
language plpgsql security definer set search_path='' as $$
declare result text;
begin
 if not public.active_wishlist_account($1) then raise exception 'Active account required'; end if;
 insert into public.wishlist_invite_links(account_owner) values($1) on conflict do nothing;
 select code into result from public.wishlist_invite_links where wishlist_invite_links.account_owner=$1;
 return result;
end $$;
create function public.accept_wishlist_invite(invited_account uuid, invite_code text, first_visit timestamptz) returns void
language plpgsql security definer set search_path='' as $$
begin
 -- first_visit comes only from the server's authenticated encrypted cookie.
 insert into public.wishlist_invite_attributions(invitee,referrer,visited_at)
 select u.id,l.account_owner,$3 from auth.users u join public.wishlist_invite_links l on l.code=$2
 where u.id=$1 and u.id<>l.account_owner and u.created_at >= $3
 and l.created_at <= $3 and $3 <= clock_timestamp() and $3 > clock_timestamp()-interval '30 days'
 and public.active_wishlist_account(u.id) and public.active_wishlist_account(l.account_owner)
 and not exists(select 1 from public.free_wishlists where owner_id=u.id and published_at is not null)
 on conflict(invitee) do nothing;
end $$;
revoke all on function public.personal_wishlist_invite(uuid), public.accept_wishlist_invite(uuid,text,timestamptz) from public,anon,authenticated;
grant execute on function public.personal_wishlist_invite(uuid), public.accept_wishlist_invite(uuid,text,timestamptz) to service_role;

create or replace function public.qualify_wishlist_referral() returns trigger language plpgsql security definer set search_path='' as $$
declare inviter uuid;
begin
 if new.owner_id is null or new.published_at is null or new.blocked_at is not null or new.expires_at <= now() then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 130001));
 if not public.active_wishlist_account(new.owner_id) or not exists(select 1 from public.free_wishlist_items where wishlist_id=new.id) then return new; end if;
 if exists(select 1 from public.free_wishlists where owner_id=new.owner_id and id<>new.id and created_at<=new.created_at) then return new; end if;
 select a.referrer into inviter from public.wishlist_invite_attributions a where a.invitee=new.owner_id;
 if inviter is null then
  select s.owner_id into inviter from public.free_wishlists s join auth.users u on u.id=new.owner_id
  where s.slug=new.source_slug and s.owner_id is not null and s.owner_id<>new.owner_id
  and s.created_at<=u.created_at and public.free_wishlist_publicly_available(s.id);
 end if;
 if inviter is not null and public.active_wishlist_account(inviter) then
  -- Serialize simultaneous credits so the third publication always earns the reward.
  perform pg_advisory_xact_lock(hashtextextended(inviter::text,130002));
  insert into public.wishlist_referrals(invitee,referrer) values(new.owner_id,inviter) on conflict(invitee) do nothing;
  if public.wishlist_referral_count(inviter)>=3 then insert into public.wishlist_design_rewards(account_owner) values(inviter) on conflict do nothing; end if;
 end if;
 return new;
end $$;
