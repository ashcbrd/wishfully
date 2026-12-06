"""Cash gift authority, quotas, media isolation and lifecycle on disposable PostgreSQL."""
import concurrent.futures
import json
import uuid


def verify_cash_gifts(sql, scalar, denied, key, owner_sql, server_sql):
    slug = uuid.uuid4().hex + 'bbbb'
    credential = key(str(uuid.uuid4()))
    other_credential = key(str(uuid.uuid4()))
    gift, other_gift, product, method, other_method = [str(uuid.uuid4()) for _ in range(5)]
    wid = scalar(server_sql + f"select create_free_wishlist('{slug}','{credential}','Cash gift test','');")
    other_slug = uuid.uuid4().hex + 'cccc'
    other_id = scalar(server_sql + f"select create_free_wishlist('{other_slug}','{other_credential}','Other cash gift','');")
    patch = json.dumps(dict(kind='cash', name='A travel fund', price=0, quantity=1, variant='', url='', description='', notes=''))
    details = json.dumps(dict(provider='An independent bank', recipient='Test recipient', account='0012345678', visibility='on'))
    def write_method(m=method, cred=credential, g=gift, revision='null', data=details):
        return server_sql + f"select write_free_wishlist_payment_method('{cred}',{revision},'{g}','{m}','{data}');"
    try:
        for cred, g in [(credential, gift), (other_credential, other_gift)]:
            sql(server_sql + f"select write_free_wishlist_item('{cred}',1,'{g}','{patch}');")
        product_patch = patch.replace('"kind": "cash"', '"kind": "item"')
        sql(server_sql + f"select write_free_wishlist_item('{credential}',2,'{product}','{product_patch}');")
        for role in ['set role anon;', owner_sql]:
            denied(role + 'select * from free_wishlist_payment_methods;')
            denied(write_method().replace(server_sql, role, 1))
            denied(role + f"select read_free_wishlist_image('{uuid.uuid4()}');")
        denied(write_method(cred=other_credential))
        denied(write_method(g=product))
        denied(write_method(data=details.replace('"on"', '"off"')))
        sql(write_method(revision=3))
        denied(write_method(revision=3))
        sql(write_method(m=other_method, cred=other_credential, g=other_gift, revision=2))
        denied(write_method(m=other_method))
        # Concurrent additions are serialized by the parent list lock.
        def add(_): return sql(write_method(m=str(uuid.uuid4())), ok=False).returncode
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            outcomes = list(pool.map(add, range(12)))
        assert outcomes.count(0) == 2
        assert scalar(f"select count(*) from free_wishlist_payment_methods where item_id='{gift}'") == '3'
        revision = int(scalar(f"select revision from free_wishlists where id='{wid}'"))
        path = f'{wid}/{uuid.uuid4()}.webp'
        denied(server_sql + f"select reserve_free_wishlist_image('{credential}',{revision},'{gift}','{path}');")
        denied(server_sql + f"select reserve_free_wishlist_image('{credential}',{revision},'{gift}','{path}','{other_method}');")
        mid = scalar(server_sql + f"select reserve_free_wishlist_image('{credential}',{revision},'{gift}','{path}','{method}');")
        assert scalar(server_sql + f"select read_free_wishlist_image('{mid}') is null") == 't'
        denied(server_sql + f"select finish_free_wishlist_image('{credential}',{revision},'{product}','{mid}');")
        denied(server_sql + f"select finish_free_wishlist_image('{credential}',{revision},'{gift}','{mid}','{other_method}');")
        sql(server_sql + f"select finish_free_wishlist_image('{credential}',{revision},'{gift}','{mid}','{method}');")
        assert scalar(server_sql + f"select read_free_wishlist_image('{mid}')->>'payment_qr'") == 'true'
        assert scalar(f"select image_id is null from free_wishlist_items where id='{gift}'") == 't'
        public = json.loads(scalar(server_sql + f"select read_free_wishlist('{slug}')"))
        cash = next(i for i in public['items'] if i['id'] == gift)
        assert cash['kind'] == 'cash' and len(cash['payment_methods']) == 3
        assert credential not in json.dumps(public) and 'management_hash' not in json.dumps(public)
        denied(server_sql + f"select write_free_wishlist_item('{credential}',null,'{gift}','{product_patch}');")
        # Revocation is immediate, including blocked and expired lists.
        sql(f"update free_wishlists set blocked_at=now() where id='{wid}';")
        assert scalar(server_sql + f"select read_free_wishlist_image('{mid}') is null") == 't'
        sql(f"update free_wishlists set blocked_at=null where id='{wid}';")
        pending = scalar(server_sql + f"select reserve_free_wishlist_image('{credential}',{revision+1},'{gift}','{wid}/{uuid.uuid4()}.webp','{method}');")
        sql(server_sql + f"select write_free_wishlist_payment_method('{credential}',{revision+1},'{gift}','{method}','{{}}',true);")
        for image in [mid, pending]:
            assert scalar(server_sql + f"select read_free_wishlist_image('{image}') is null") == 't'
            assert scalar(f"select item_id is null from free_wishlist_images where id='{image}'") == 't'
        sql(f"update free_wishlists set expires_at=now()-interval '1 second' where id='{wid}';")
        denied(write_method())
        assert scalar(server_sql + f"select read_free_wishlist('{slug}') is null") == 't'
        sql(server_sql + 'select cleanup_free_wishlists();')
        assert scalar(f"select count(*) from free_wishlist_payment_methods where item_id='{gift}'") == '0'
        print('PASS: cash gift provider-neutral details, sharing consent, RLS, cross-list/method isolation, atomic 3-method quota, lossless-media ownership and expiry cleanup')
    finally:
        for list_id, list_slug in [(wid, slug), (other_id, other_slug)]:
            sql(f"delete from free_wishlists where id='{list_id}';delete from free_wishlist_images where path like '{list_id}/%';delete from free_wishlist_tombstones where slug='{list_slug}';")
