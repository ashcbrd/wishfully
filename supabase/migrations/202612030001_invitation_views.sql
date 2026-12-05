-- Separate bearer links for invitation-only and invitation-with-wishlist views.
-- Existing full invitation links stay valid. Never return the full slug from
-- the invitation-only read or pass it through a client component/action binding.
alter table public.events add column invitation_slug text not null
  default encode(extensions.gen_random_bytes(18), 'hex') unique
  check (invitation_slug ~ '^[a-f0-9]{36}$');
alter table public.events alter column accent set default '#702d44';

create function public.read_invitation(public_slug text, invite_digest text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare full_slug text; result jsonb;
begin
  select slug into full_slug from public.events where invitation_slug = public_slug;
  if full_slug is null then return null; end if;
  result := public.read_event_v2(full_slug, invite_digest);
  if result is null then return null; end if;
  return (result - 'gifting_deadline') || jsonb_build_object('has_wishlist', false, 'items', '[]'::jsonb);
end $$;

create function public.invitation_link_state(public_slug text, invite_digest text)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select public.invitation_state(e.slug, invite_digest)
    from public.events e where e.invitation_slug = public_slug), 'unavailable')
$$;

create function public.save_invitation_rsvp(public_slug text, invite_digest text,
  session_digest text, management_digest text, guest_name text, going boolean,
  party jsonb, response_answers jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare full_slug text;
begin
  select slug into full_slug from public.events where invitation_slug = public_slug;
  if full_slug is null then raise exception 'Unavailable'; end if;
  -- The existing routine owns access, deadline, capacity, locking and retry rules.
  return public.save_rsvp(full_slug, invite_digest, session_digest,
    management_digest, guest_name, going, party, response_answers);
end $$;

revoke all on function public.read_invitation(text,text),
  public.invitation_link_state(text,text),
  public.save_invitation_rsvp(text,text,text,text,text,boolean,jsonb,jsonb)
  from public, anon, authenticated;
grant execute on function public.read_invitation(text,text),
  public.invitation_link_state(text,text),
  public.save_invitation_rsvp(text,text,text,text,text,boolean,jsonb,jsonb)
  to service_role;
