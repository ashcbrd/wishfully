"""Combined cash gift setup retains authorization, atomicity and retry boundaries."""
import concurrent.futures
import json
import uuid


def verify_cash_gift_setup(sql, scalar, denied, key, server_sql):
    slug = uuid.uuid4().hex + 'aaaa'
    credential = key(slug)
    wid = scalar(server_sql + f"select create_free_wishlist('{slug}','{credential}','Setup test','',null,true);")
    gift, method = str(uuid.uuid4()), str(uuid.uuid4())
    patch = json.dumps(dict(kind='cash', name='Travel', price=None, quantity=1, variant='', url='', description='', notes=''))
    details = json.dumps(dict(provider='My bank', recipient='Sample', account='12345', visibility='on'))
    def call(revision=1, payment=details, secret=credential, item=gift, method_id=method):
        return f"select write_free_wishlist_cash_gift('{secret}',{revision},'{item}','{patch}','{method_id}','{payment}');"
    try:
        expiry = scalar(f"select expires_at from free_wishlists where id='{wid}'")
        for role in ['anon', 'authenticated']:
            denied(f'set role {role};' + call())
        denied(server_sql + call(secret=key('wrong')))
        denied(server_sql + call(revision='null'))
        denied(server_sql + call(payment=details.replace('"on"', '"off"')))
        denied(server_sql + call(payment=details.replace('"Sample"', '""')))
        assert scalar(f"select count(*) from free_wishlist_items where wishlist_id='{wid}'") == '0'
        assert scalar(f"select revision from free_wishlists where id='{wid}'") == '1'
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
            results = list(pool.map(lambda _: sql(server_sql + call(), ok=False).returncode, range(6)))
        assert results.count(0) == 1
        assert scalar(f"select count(*) from free_wishlist_items where wishlist_id='{wid}'") == '1'
        assert scalar(f"select count(*) from free_wishlist_payment_methods where item_id='{gift}'") == '1'
        assert scalar(f"select revision from free_wishlists where id='{wid}'") == '3'
        assert scalar(f"select expires_at from free_wishlists where id='{wid}'") == expiry
        denied(server_sql + call())
        denied(server_sql + call(revision=3, item=str(uuid.uuid4())))
        assert scalar(f"select count(*) from free_wishlist_items where wishlist_id='{wid}'") == '1'
        for revision in range(3, 21, 2):
            sql(server_sql + call(revision=revision, item=str(uuid.uuid4()), method_id=str(uuid.uuid4())))
        denied(server_sql + call(revision=21, item=str(uuid.uuid4()), method_id=str(uuid.uuid4())))
        assert scalar(f"select count(*) from free_wishlist_items where wishlist_id='{wid}'") == '10'
        assert scalar(f"select count(*) from free_wishlist_payment_methods p join free_wishlist_items i on i.id=p.item_id where i.wishlist_id='{wid}'") == '10'
        print('PASS: combined cash setup, service-only access, consent, rollback, method isolation, concurrent retries, quota and unchanged expiry')
    finally:
        sql(f"delete from free_wishlists where id='{wid}';delete from free_wishlist_tombstones where slug='{slug}';")
