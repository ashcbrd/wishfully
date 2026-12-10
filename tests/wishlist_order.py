"""Saved order is exact, private, revision-checked and shared by both projections."""
import concurrent.futures
import json
import uuid


def verify_wishlist_order(sql, scalar, denied, key, server_sql):
    slug = uuid.uuid4().hex + 'bbbb'
    credential = key(slug)
    ids = []
    try:
        wid = scalar(server_sql + f"select create_free_wishlist('{slug}','{credential}','Order fixture','');")
        ids.append(wid)
        other = scalar(server_sql + f"select create_free_wishlist('{uuid.uuid4().hex}cccc','{key(slug+'other')}','Other fixture','');")
        ids.append(other)
        foreign = str(uuid.uuid4())
        foreign_patch = json.dumps(dict(name='Other gift', kind='item', price=None, quantity=1, variant='', url='', description='', notes=''))
        sql(server_sql + f"select write_free_wishlist_item('{key(slug+'other')}',1,'{foreign}','{foreign_patch}',false);")
        revision = lambda: scalar(f"select revision from free_wishlists where id='{wid}'")
        expiry = scalar(f"select expires_at from free_wishlists where id='{wid}'")
        gifts = [str(uuid.uuid4()) for _ in range(4)]
        def add(gift, name):
            patch = json.dumps(dict(name=name, kind='item', price=None, quantity=1, variant='', url='', description='', notes=''))
            sql(server_sql + f"select write_free_wishlist_item('{credential}',{revision()},'{gift}','{patch}',false);")
        for i, gift in enumerate(gifts[:3]): add(gift, str(i))
        def write(order, rev=None, secret=credential):
            values = ','.join("'" + gift + "'" for gift in order)
            return f"select reorder_free_wishlist_items('{secret}',{rev or revision()},array[{values}]::uuid[]);"
        def read(function, argument):
            return [item['id'] for item in json.loads(scalar(server_sql + f"select {function}('{argument}')"))['items']]
        desired = list(reversed(gifts[:3]))
        sql(server_sql + write(desired))
        assert read('read_owned_free_wishlist', credential) == desired
        assert read('read_free_wishlist', slug) == desired
        denied(server_sql + write(desired, secret=key('wrong')))
        denied(server_sql + write(desired[:-1]))
        denied(server_sql + write([desired[0]] * 3))
        denied(server_sql + write([desired[0], desired[1], str(uuid.uuid4())]))
        denied(server_sql + write([desired[0], desired[1], foreign]))
        denied(server_sql + write(desired, rev='null'))
        denied(server_sql + write(desired, rev='0'))
        for role in ['anon', 'authenticated']:
            denied(f'set role {role};' + write(desired))
        old_revision = revision()
        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(lambda order: sql(server_sql + write(order, old_revision), ok=False).returncode, [desired, gifts[:3]]))
        assert results.count(0) == 1
        denied(server_sql + write(desired, old_revision))
        saved = read('read_free_wishlist', slug)
        add(gifts[3], 'Append me')
        assert read('read_free_wishlist', slug) == saved + [gifts[3]]
        sql(server_sql + write([gifts[3]] + saved))
        assert read('read_owned_free_wishlist', credential) == [gifts[3]] + saved
        assert scalar(f"select expires_at from free_wishlists where id='{wid}'") == expiry
        sql(f"update free_wishlists set blocked_at=now() where id='{wid}'")
        denied(server_sql + write(gifts))
        sql(f"update free_wishlists set blocked_at=null,expires_at=now()-interval '1 second' where id='{wid}'")
        denied(server_sql + write(gifts))
        print('PASS: exact gift order, append behavior, public/editor persistence, grants, stale/concurrent writes and expiry')
    finally:
        for wid in ids: sql(f"delete from free_wishlists where id='{wid}'")
