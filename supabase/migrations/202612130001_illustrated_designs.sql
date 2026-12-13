-- Referral credits are granted once per distinct verified account, after its
-- first wishlist with gifts is published through an existing public wishlist.
create table public.wishlist_referrals (
 invitee uuid primary key references auth.users(id) on delete cascade,
 referrer uuid not null references auth.users(id) on delete cascade,
 qualified_at timestamptz not null default now(),
 check(invitee <> referrer)
);
alter table public.wishlist_referrals enable row level security;
revoke all on public.wishlist_referrals from anon, authenticated;
grant select on public.wishlist_referrals to service_role;
create table public.wishlist_design_rewards (
 account_owner uuid primary key references auth.users(id) on delete cascade,
 unlocked_at timestamptz not null default now()
);
alter table public.wishlist_design_rewards enable row level security;
revoke all on public.wishlist_design_rewards from anon, authenticated;
grant select on public.wishlist_design_rewards to service_role;
create function public.wishlist_referral_count(account_owner uuid)
returns integer language sql stable security definer set search_path='' as $$
 select greatest((select count(*)::integer from public.wishlist_referrals where referrer=$1),case when exists(select 1 from public.wishlist_design_rewards where account_owner=$1) then 3 else 0 end);
$$;
revoke all on function public.wishlist_referral_count(uuid) from public,anon,authenticated;
grant execute on function public.wishlist_referral_count(uuid) to service_role;

create function public.qualify_wishlist_referral() returns trigger language plpgsql security definer set search_path='' as $$
declare inviter uuid;
begin
 if new.owner_id is null or new.published_at is null or new.source_slug is null or new.blocked_at is not null or new.expires_at <= now() then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 130001));
 if not public.active_wishlist_account(new.owner_id) or not exists(select 1 from public.free_wishlist_items where wishlist_id=new.id) then return new; end if;
 -- An existing account with another list cannot count as a newly invited creator.
 if exists(select 1 from public.free_wishlists where owner_id=new.owner_id and id<>new.id and created_at<=new.created_at) then return new; end if;
 select s.owner_id into inviter from public.free_wishlists s join auth.users u on u.id=new.owner_id
 where s.slug=new.source_slug and s.owner_id is not null and s.owner_id<>new.owner_id
 and s.created_at<=u.created_at and public.free_wishlist_publicly_available(s.id);
 if inviter is not null then
  insert into public.wishlist_referrals(invitee,referrer) values(new.owner_id,inviter) on conflict(invitee) do nothing;
  if public.wishlist_referral_count(inviter)>=3 then insert into public.wishlist_design_rewards(account_owner) values(inviter) on conflict do nothing; end if;
 end if;
 return new;
end $$;
revoke all on function public.qualify_wishlist_referral() from public,anon,authenticated;
create trigger qualify_wishlist_referral after insert or update of published_at,owner_id on public.free_wishlists for each row execute function public.qualify_wishlist_referral();

alter table public.free_wishlists drop constraint free_wishlists_cover_check;
alter table public.free_wishlists add constraint free_wishlists_cover_check check(cover in ('gifts','hearts','minimal','keepsake','journal','evening','velvet','daydream','conservatory','christmas'));
create function public.enforce_special_wishlist_design() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and new.cover is not distinct from old.cover then return new; end if;
 if new.cover in ('velvet','daydream','conservatory','christmas') then
  if new.owner_id is null or not public.active_wishlist_account(new.owner_id) then raise exception 'Active account required'; end if;
  if new.cover='christmas' and now()>='2027-01-06T16:00:00Z'::timestamptz then raise exception 'Season ended'; end if;
  if new.cover in ('velvet','daydream','conservatory') and public.wishlist_referral_count(new.owner_id)<3 then raise exception 'Three referrals required'; end if;
 end if;
 return new;
end $$;
revoke all on function public.enforce_special_wishlist_design() from public,anon,authenticated;
create trigger enforce_special_wishlist_design before insert or update of cover on public.free_wishlists for each row execute function public.enforce_special_wishlist_design();
