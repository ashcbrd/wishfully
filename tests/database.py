from wishlist_display_names import verify_wishlist_display_names
from wishlist_order import verify_wishlist_order
from wishlist_links import verify_wishlist_links
"""Real PostgreSQL authorization/concurrency tests. Disposable LOCAL database only.
Run migrations first. TEST_DATABASE_URL and TEST_DATABASE_IS_DISPOSABLE=1 required.
"""
from free_wishlists import verify_free_wishlists
from cash_gifts import verify_cash_gifts
from cash_gift_setup import verify_cash_gift_setup
from wishlist_accounts import verify_wishlist_accounts
from wishlist_themes import verify_wishlist_themes
from wishlist_publication import verify_wishlist_publication
from wishlist_budgets import verify_wishlist_budgets
import concurrent.futures
import hashlib
import os
import subprocess
import uuid
from urllib.parse import urlparse

url = os.environ['TEST_DATABASE_URL']
assert os.environ.get('TEST_DATABASE_IS_DISPOSABLE') == '1'
assert urlparse(url).hostname in ('127.0.0.1', 'localhost'), 'Local disposable database only'
def sql(statement, ok=True):
    result = subprocess.run(['psql', url, '-XqAt', '-v', 'ON_ERROR_STOP=1', '-c', statement], text=True, capture_output=True)
    if ok and result.returncode: raise AssertionError(result.stderr)
    return result
def scalar(statement): return sql(statement).stdout.strip().split('\n')[-1]
def denied(statement): assert sql(statement, ok=False).returncode != 0, statement
def key(value): return hashlib.sha256(value.encode()).hexdigest()
owner, other, event, item, second = [str(uuid.uuid4()) for _ in range(5)]
slug = uuid.uuid4().hex + 'aaaa'
owner_sql = f"set role authenticated;set request.jwt.claim.sub='{owner}';"
other_sql = f"set role authenticated;set request.jwt.claim.sub='{other}';"
server_sql = 'set role service_role;'
checks = []
sql(f"insert into auth.users(id,email) values('{owner}','{owner}@example.test'),('{other}','{other}@example.test');")
try:
    event=scalar(owner_sql+f"insert into events(owner_id,slug,title,starts_at,location,minimum,maximum) values('{owner}','{slug}','Test',now(),'Manila',0,50000) returning id;")
    sql(f"insert into items(id,event_id,name,price,quantity) values('{item}','{event}','Gift',100,1);")
    denied(owner_sql+f"insert into events(owner_id,slug,title,starts_at,location,minimum,maximum,premium_until) values('{owner}','exploit','Bad',now(),'X',0,1,now()+interval '1 year');")
    denied(owner_sql+f"update events set premium_until=now()+interval '1 year' where id='{event}';")
    assert scalar(other_sql+f"select count(*) from events where id='{event}'")=='0'
    denied(other_sql+f"select update_event('{event}',1,'{{\"title\":\"Hijack\"}}');")
    denied('set role anon;select read_event(\''+slug+'\');')
    denied(owner_sql+'select * from reservations;')
    denied(owner_sql+'select token_hash,session_hash from rsvps;')
    denied(owner_sql+'select encrypted_payload from outbox;')
    checks.append('RLS and column grants reject cross-host access, entitlement injection and secret reads')
    sql(owner_sql+f"select set_event_state('{event}','published');")
    first=scalar(f"select first_published_at::text from events where id='{event}'")
    sql(owner_sql+f"select set_event_state('{event}','unpublished');select set_event_state('{event}','published');")
    assert scalar(f"select first_published_at::text from events where id='{event}'")==first
    revision=int(scalar(f"select revision from events where id='{event}'"))
    sql(owner_sql+f"select update_event('{event}',{revision},'{{\"title\":\"Updated\"}}');")
    denied(owner_sql+f"select update_event('{event}',{revision},'{{\"title\":\"Stale\"}}');")
    denied(owner_sql+f"select update_item('{item}','{{\"name\":\"Changed\"}}');")
    checks.append('publication clock immutable; stale edits and published gift identity changes rejected')
    invitation_slug=scalar(owner_sql+f"select invitation_slug from events where id='{event}'")
    assert invitation_slug != slug and len(invitation_slug)==36
    denied(owner_sql+f"update events set invitation_slug='{slug}' where id='{event}'")
    denied('set role anon;'+f"select read_invitation('{invitation_slug}','');")
    denied(owner_sql+f"select read_invitation('{invitation_slug}','');")
    invitation=scalar(server_sql+f"select read_invitation('{invitation_slug}','')")
    assert 'Gift' not in invitation and slug not in invitation
    assert scalar(server_sql+f"select read_invitation('{invitation_slug}','')->>'has_wishlist'")=='false'
    assert scalar(server_sql+f"select jsonb_array_length(read_invitation('{invitation_slug}','')->'items')")=='0'
    assert scalar(server_sql+f"select read_event_v2('{invitation_slug}','') is null")=='t'
    assert scalar(server_sql+f"select read_invitation('{slug}','') is null")=='t'
    denied(server_sql+f"select reserve_gift_v2('{invitation_slug}','{item}',1,'{key('view-session'+slug)}','{key('view-token'+slug)}','');")
    checks.append('invitation-only link has an independent slug, omits gift data, and cannot become a wishlist or reserve gifts')
    def claim(n):
        token=key(slug+str(n))
        result=sql(server_sql+f"select reserve_gift_v2('{slug}','{item}',1,'{token}','{token}','');",ok=False)
        return token,result.returncode
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool: claims=list(pool.map(claim,range(50)))
    winners=[t for t,code in claims if code==0]
    assert len(winners)==1,claims
    token=winners[0]
    sql(server_sql+f"select reserve_gift_v2('{slug}','{item}',1,'{token}','{token}','');")
    rid=scalar(f"select id from reservations where token_hash='{token}'")
    assert scalar(server_sql+f"select count(*) from read_own_reservations('{token}')")=='1'
    denied(server_sql+f"select manage_own_reservation('{'0'*64}','{rid}','canceled');")
    sql(server_sql+f"select manage_reservation('{token}','purchased');")
    denied(server_sql+f"select manage_reservation('{token}','canceled');")
    sql(server_sql+f"select manage_reservation('{token}','reserved');select manage_reservation('{token}','canceled');select manage_reservation('{token}','canceled');")
    denied(server_sql+f"select reserve_gift_v2('{slug}','{item}',1,'{token}','{token}','');")
    assert claim(51)[1]==0
    replacement=key('replacement'+slug)
    sql(server_sql+f"select rotate_reservation('{key(slug+'51')}','{replacement}');")
    denied(server_sql+f"select manage_reservation('{key(slug+'51')}','canceled');")
    sql(server_sql+f"select manage_reservation('{replacement}','canceled');")
    checks.append('50 simultaneous claims yield exactly one; retries, ownership, purchase correction, cancellation and token rotation verified')
    invite=key('invite'+slug)
    household=scalar(owner_sql+f"select create_household('{event}','Family',2,'{invite}');")
    sql(f"update events set access_mode='invite_only' where id='{event}'")
    assert scalar(server_sql+f"select read_event_v2('{slug}','') is null")=='t'
    assert scalar(server_sql+f"select read_event_v2('{slug}','{invite}') is not null")=='t'
    denied(server_sql+f"select reserve_gift_v2('{slug}','{item}',1,'{token}','{token}','');")
    response_key=key('response'+slug)
    args=f"'{slug}','{invite}','{token}','{response_key}','Family',true,'[\"A\",\"B\"]','{{}}'"
    assert scalar(server_sql+f"select read_invitation('{invitation_slug}','') is null")=='t'
    assert scalar(server_sql+f"select read_invitation('{invitation_slug}','{invite}') is not null")=='t'
    response=scalar(server_sql+f"select save_invitation_rsvp({args.replace(slug, invitation_slug, 1)});")
    assert scalar(server_sql+f"select save_rsvp({args});")==response
    assert scalar(f"select count(*) from rsvps where event_id='{event}'")=='1'
    denied(server_sql+f"select edit_rsvp('{response_key}',true,'[\"A\",\"B\",\"C\"]');")
    sql(server_sql+f"select edit_rsvp('{response_key}',false,'[]');select edit_rsvp('{response_key}',true,'[\"A\",\"B\"]');")
    sql(owner_sql+f"select revoke_household('{household}');")
    assert scalar(server_sql+f"select read_event_v2('{slug}','{invite}') is null")=='t'
    assert scalar(server_sql+f"select read_invitation('{invitation_slug}','{invite}') is null")=='t'
    denied(server_sql+f"select save_invitation_rsvp({args.replace(slug, invitation_slug, 1)});")
    denied(server_sql+f"select edit_rsvp('{response_key}',false,'[]');")
    checks.append('invite-only access, household capacity, RSVP retry deduplication, response edit and revoked links verified')
    denied(owner_sql+f"select set_table('{event}',null,'Table',8,'round',0,0);")
    denied(owner_sql+f"select update_event('{event}',{revision+1},'{{\"hide_branding\":true}}');")
    provider=str(uuid.uuid4())
    denied(server_sql+f"select id from begin_checkout('{event}','{other}',29900);")
    denied(owner_sql+f"select id from begin_checkout('{event}','{owner}',29900);")
    payment=scalar(server_sql+f"select id from begin_checkout('{event}','{owner}',29900);")
    denied(server_sql+f"select id from begin_checkout('{event}','{owner}',29900);")
    sql(f"update payments set provider_id='{provider}' where id='{payment}';")
    denied(server_sql+f"select confirm_payment('{payment}','{provider}',now(),1);")
    sql(server_sql+f"select confirm_payment('{payment}','{provider}',now(),29900);")
    until=scalar(f"select premium_until::text from events where id='{event}'")
    sql(server_sql+f"select confirm_payment('{payment}','{provider}',now()+interval '1 day',29900);")
    assert scalar(f"select premium_until::text from events where id='{event}'")==until
    sql(owner_sql+f"select set_cohost('{event}','{other}@example.test',false);")
    assert scalar(other_sql+f"select count(*) from events where id='{event}'")=='1'
    denied(other_sql+f"select set_cohost('{event}','{owner}@example.test',true);")
    denied(other_sql+'select * from reservations;')
    sql(owner_sql+f"select set_table('{event}',null,'Table',2,'round',100,100);")
    tid=scalar(f"select id from event_tables where event_id='{event}'")
    sql(owner_sql+f"select assign_seat('{tid}','{response}',0,1);")
    denied(owner_sql+f"select assign_seat('{tid}','{response}',1,1);")
    denied(owner_sql+f"select assign_seat('{tid}','{response}',1,3);")
    denied(owner_sql+f"select assign_seat('{tid}','{uuid.uuid4()}',0,1);")
    sql(f"update rsvps set members='[\"A\"]' where id='{response}';")
    assert scalar(f"select count(*) from seats where rsvp_id='{response}'")=='0'
    sql(owner_sql+f"select set_cohost('{event}','{other}@example.test',true);")
    assert scalar(other_sql+f"select count(*) from events where id='{event}'")=='0'
    checks.append('Premium payment exact amount and replay protection; co-host revocation; seat capacity, uniqueness and RSVP invalidation')
    path=event+'/'+str(uuid.uuid4())+'.webp'
    media=scalar(owner_sql+f"select reserve_media('{event}','{path}','gallery');")
    sql(owner_sql+f"select finish_media('{media}');")
    denied(other_sql+f"select remove_media('{media}');")
    sql(owner_sql+f"select remove_media('{media}');")
    assert scalar(f"select event_id is null from media where id='{media}'")=='t'
    sql(f"update events set rsvp_deadline=now()+interval '1 day' where id='{event}'")
    current=scalar(f"select revision from events where id='{event}'")
    sql(owner_sql+f"select update_event('{event}',{current},'{{\"custom_questions\":[\"Food preference?\"]}}');")
    assert scalar(f"select rsvp_deadline is not null from events where id='{event}'")=='t'
    assert scalar(server_sql+f"select consume_limit('test-{slug}',1,60)")=='t'
    assert scalar(server_sql+f"select consume_limit('test-{slug}',1,60)")=='f'
    checks.append('media permissions, partial-update deadlines and shared atomic rate limits')
    layout_revision=scalar(f"select layout_revision from events where id='{event}'")
    layout='[{"id":"'+tid+'","x":250,"y":350}]'
    sql(owner_sql+f"select save_layout('{event}',{layout_revision},'{layout}');")
    denied(owner_sql+f"select save_layout('{event}',{layout_revision},'{layout}');")
    assert scalar(f"select x from event_tables where id='{tid}'")=='250'
    assert scalar(f"select seating_review from rsvps where id='{response}'")=='t'
    sql(owner_sql+f"select acknowledge_seating('{response}');")
    assert scalar(f"select seating_review from rsvps where id='{response}'")=='f'
    jobs=[str(uuid.uuid4()) for _ in range(3)]
    for job in jobs: sql(f"insert into outbox(id,event_id,encrypted_payload,dedupe,kind) values('{job}','{event}','opaque-test','test-{job}','reminder');")
    sql(owner_sql+f"select cancel_reminder('{jobs[0]}');")
    assert scalar(f"select encrypted_payload='' and status='canceled' from outbox where id='{jobs[0]}'")=='t'
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        claimed=list(pool.map(lambda _:scalar(server_sql+'select id from claim_outbox(1);'),range(2)))
    assert set(claimed)==set(jobs[1:])
    denied(owner_sql+f"select cancel_reminder('{jobs[1]}');")
    sql(f"update guest_sessions set expires_at=now()-interval '1 second' where hash='{token}';")
    assert scalar(server_sql+f"select count(*) from read_own_reservations('{token}')")=='0'
    denied(server_sql+f"select manage_own_reservation('{token}','{rid}','canceled');")
    sql(server_sql+f"select manage_reservation('{token}','canceled');")
    assert scalar("select (((timestamptz '2024-02-28 20:00:00+00' at time zone 'Asia/Manila')+interval '12 months') at time zone 'Asia/Manila')=timestamptz '2025-02-27 20:00:00+00'")=='t'
    checks.append('versioned layouts, seating review, parallel outbox leases, reminder cancellation, server-side session TTL and Manila leap-day clamping')

    sql(f"update events set expires_at=now()-interval '1 second',premium_until=null where id='{event}';")
    assert scalar(server_sql+f"select read_event_v2('{slug}','{invite}') is null")=='t'
    assert claim(52)[1]!=0
    sql(f"insert into events(id,owner_id,slug,title,starts_at,location,minimum,maximum) values('{second}','{owner}','{slug}-delete','Delete',now(),'Manila',0,50000);")
    second_payment=scalar(server_sql+f"select id from begin_checkout('{second}','{owner}',29900);")
    second_provider=str(uuid.uuid4())
    sql(f"update payments set provider_id='{second_provider}' where id='{second_payment}'")
    sql(server_sql+f"select confirm_payment('{second_payment}','{second_provider}','2024-02-28T20:00:00Z',29900);")
    assert scalar(f"select premium_until=timestamptz '2025-02-27T20:00:00Z' from events where id='{second}'")=='t'
    sql(server_sql+f"select reverse_payment('{second_payment}');")
    assert scalar(f"select premium_until is null and expires_at is null from events where id='{second}'")=='t'
    sql(owner_sql+f"select request_event_delete('{second}');select restore_event('{second}');")
    assert scalar(f"select deleted_at is null from events where id='{second}'")=='t'
    sql(owner_sql+'select request_account_delete();')
    assert scalar(owner_sql+f"select count(*) from events where id='{second}'")=='0'
    sql(owner_sql+'select cancel_account_delete();')
    assert scalar(f"select deleted_at is null from events where id='{second}'")=='t'
    sql(f"update events set expires_at=now()-interval '31 days',deleted_at=now()-interval '31 days' where id='{second}';")
    sql(server_sql+'select cleanup_expired();')
    assert scalar(f"select count(*) from events where id='{second}'")=='0'
    assert scalar(f"select count(*) from tombstones where slug='{slug}-delete'")=='1'
    checks.append('request-time expiry, deletion restore/cancel and grace-period purge with tombstones')
    verify_free_wishlists(sql, scalar, denied, key, owner_sql, server_sql)
    verify_cash_gifts(sql, scalar, denied, key, owner_sql, server_sql)
    verify_cash_gift_setup(sql, scalar, denied, key, server_sql)
    verify_wishlist_accounts(sql, scalar, denied, key, server_sql)
    verify_wishlist_themes(sql, scalar, denied, key, server_sql)
    verify_wishlist_order(sql, scalar, denied, key, server_sql)
    verify_wishlist_links(sql, scalar, denied, key, server_sql)
    verify_wishlist_publication(sql, scalar, denied, key, server_sql)
    verify_wishlist_budgets(sql, scalar, denied, key, server_sql)
    verify_wishlist_display_names(sql, scalar, denied, key, server_sql)
    for check in checks: print('PASS:',check)
finally:
    sql(f"delete from events where id in ('{event}','{second}');delete from payments where owner_id in ('{owner}','{other}');delete from media where path like '{event}/%';delete from auth.users where id in ('{owner}','{other}');delete from tombstones where slug like '{slug}%';delete from rate_buckets where key='test-{slug}';delete from audit where resource in ('{event}','{second}');")
