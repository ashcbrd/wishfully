"""Real ownership, quota, lifecycle and private projection checks for saved wishlists."""
import concurrent.futures
import json
import uuid


def verify_wishlist_accounts(sql, scalar, denied, key, server_sql):
    first, second, unverified = [str(uuid.uuid4()) for _ in range(3)]
    slugs = [uuid.uuid4().hex + 'aaaa' for _ in range(4)]
    credentials = [key(s) for s in slugs]
    ids = []
    patch = dict(kind='item', name='Account gift', price=50000, quantity=1, variant='', url='', description='', notes='')

    def create(index, owner='null'):
        owner_sql = 'null' if owner == 'null' else f"'{owner}'::uuid"
        wid = scalar(server_sql + f"select create_free_wishlist('{slugs[index]}','{credentials[index]}','Account fixture','',{owner_sql});")
        ids.append(wid)
        return wid

    def write(credential, gift=None, kind='item'):
        data = json.dumps(dict(patch, kind=kind))
        return server_sql + f"select write_free_wishlist_item('{credential}',null,'{gift or uuid.uuid4()}','{data}');"

    def claim(credential, user):
        return server_sql + f"select claim_free_wishlist('{credential}','{user}');"

    try:
        for user in [first, second, unverified]:
            confirmed = 'null' if user == unverified else 'now()'
            sql(f"insert into auth.users(id,email,email_confirmed_at) values('{user}','{user}@example.test',{confirmed});")
        wid = create(0)
        expiry = scalar(f"select expires_at from free_wishlists where id='{wid}'")
        denied(claim(key('wrong'), first))
        denied(claim(credentials[0], unverified))
        denied(server_sql + f"select create_free_wishlist('{slugs[3]}','{credentials[3]}','Invalid','','{unverified}');")
        for role in ['set role anon;', f"set role authenticated;set request.jwt.claim.sub='{first}';"]:
            denied(role + f"select claim_free_wishlist('{credentials[0]}','{first}');")
            denied(role + f"select management_hash,owner_id from free_wishlists where id='{wid}';")
        # Cash gifts and ordinary items consume the same parent-row-locked allowance.
        cash = str(uuid.uuid4())
        sql(write(credentials[0], cash, 'cash'))
        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
            outcomes = list(pool.map(lambda _: sql(write(credentials[0]), ok=False).returncode, range(24)))
        assert outcomes.count(0) == 9
        assert scalar(f"select count(*) from free_wishlist_items where wishlist_id='{wid}'") == '10'
        assert scalar(server_sql + f"select read_owned_free_wishlist('{credentials[0]}')->>'item_limit'") == '10'
        before_claim = scalar(f"select revision from free_wishlists where id='{wid}'")
        sql(claim(credentials[0], first))
        # A deletion authorized while anonymous must lose to a completed claim.
        denied(server_sql + f"select delete_free_wishlist('{credentials[0]}',{before_claim});")
        assert scalar(f"select count(*) from free_wishlists where id='{wid}'") == '1'
        revision = scalar(f"select revision from free_wishlists where id='{wid}'")
        sql(claim(credentials[0], first))
        assert scalar(f"select revision from free_wishlists where id='{wid}'") == revision
        denied(claim(credentials[0], second))
        assert scalar(f"select expires_at from free_wishlists where id='{wid}'") == expiry
        assert scalar(server_sql + f"select read_owned_free_wishlist('{credentials[0]}')->>'item_limit'") == '20'
        public = scalar(server_sql + f"select read_free_wishlist('{slugs[0]}')")
        for private in ['owner_id', 'management_hash', 'account_linked', 'item_limit', credentials[0], first]:
            assert private not in public
        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
            outcomes = list(pool.map(lambda _: sql(write(credentials[0]), ok=False).returncode, range(30)))
        assert outcomes.count(0) == 10
        assert scalar(f"select count(*) from free_wishlist_items where wishlist_id='{wid}'") == '20'
        sql(write(credentials[0], cash, 'cash'))  # Existing gifts remain editable at the cap.

        # Two competing accounts cannot both claim the same bearer link.
        race = create(1)
        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
            outcomes = list(pool.map(lambda user: sql(claim(credentials[1], user), ok=False).returncode, [first, second]))
        assert outcomes.count(0) == 1
        assert scalar(f"select owner_id is not null from free_wishlists where id='{race}'") == 't'

        # Historical larger lists survive the lower cap; only new insertions are blocked.
        legacy = create(2, first)
        for _ in range(25):
            sql(f"insert into free_wishlist_items(id,wishlist_id,name,price) values('{uuid.uuid4()}','{legacy}','Historical gift',100);")
        gift = scalar(f"select id from free_wishlist_items where wishlist_id='{legacy}' limit 1")
        sql(write(credentials[2], gift))
        denied(write(credentials[2]))
        assert scalar(f"select count(*) from free_wishlist_items where wishlist_id='{legacy}'") == '25'

        # Account deletion hides pages AND media without waiting for scheduled cleanup.
        mid = str(uuid.uuid4())
        sql(f"insert into free_wishlist_images(id,item_id,path,ready) values('{mid}','{gift}','{legacy}/{uuid.uuid4()}.webp',true);update free_wishlist_items set image_id='{mid}' where id='{gift}';")
        actor = f"set role authenticated;set request.jwt.claim.sub='{first}';"
        sql(actor + 'select request_account_delete();')
        assert scalar(server_sql + f"select read_free_wishlist('{slugs[2]}') is null") == 't'
        assert scalar(server_sql + f"select read_owned_free_wishlist('{credentials[2]}') is null") == 't'
        assert scalar(server_sql + f"select read_free_wishlist_image('{mid}') is null") == 't'
        denied(write(credentials[2], gift))
        denied(server_sql + f"select create_free_wishlist('{slugs[3]}','{credentials[3]}','Deleted account','','{first}');")
        sql(actor + 'select cancel_account_delete();')
        assert scalar(server_sql + f"select read_free_wishlist('{slugs[2]}') is not null") == 't'
        assert scalar(server_sql + f"select read_free_wishlist_image('{mid}') is not null") == 't'
        sql(f"update free_wishlists set expires_at=now()-interval '1 second' where id='{legacy}';")
        denied(write(credentials[2]))
        sql(f"delete from auth.users where id='{first}';")
        assert scalar(f"select count(*) from free_wishlists where owner_id='{first}'") == '0'
        assert scalar(f"select count(*) from free_wishlist_tombstones where slug='{slugs[2]}'") == '1'
        assert scalar(f"select item_id is null from free_wishlist_images where id='{mid}'") == 't'
        print('PASS: verified ownership, competing claims, private/public separation, atomic 10/20 item and cash quotas, historical gifts, account deletion/media hiding and cascade ledger')
    finally:
        for user in [first, second, unverified]:
            sql(f"delete from auth.users where id='{user}';")
        for wid in ids:
            sql(f"delete from free_wishlists where id='{wid}';delete from free_wishlist_images where path like '{wid}/%';")
        for slug in slugs:
            sql(f"delete from free_wishlist_tombstones where slug='{slug}';")
