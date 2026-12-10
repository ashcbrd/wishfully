"""Nullable standalone budgets preserve publication and amount privacy."""
import json
import uuid


def verify_wishlist_budgets(sql, scalar, denied, key, server_sql):
    slug = uuid.uuid4().hex + 'aaaa'
    credential = key(slug)
    gift = str(uuid.uuid4())
    wid = None
    try:
        wid = scalar(server_sql + f"select create_free_wishlist('{slug}','{credential}','Optional budget','',null,true);")
        patch = dict(kind='item', name='Running shoes', price=None, quantity=1, variant='', url='', description='', notes='')
        def write(revision, amount, secret=credential):
            return f"select write_free_wishlist_item('{secret}',{revision},'{gift}','{json.dumps(dict(patch, price=amount))}');"
        for role in ['anon', 'authenticated']:
            denied(f'set role {role};' + write(1, None))
        denied(server_sql + write(1, None, key('wrong')))
        sql(server_sql + write(1, None))
        assert scalar(f"select price is null from free_wishlist_items where id='{gift}'") == 't'
        assert json.loads(scalar(server_sql + f"select read_owned_free_wishlist('{credential}')"))['items'][0]['price'] is None
        assert scalar(server_sql + f"select read_free_wishlist('{slug}') is null") == 't'
        sql(server_sql + f"select publish_free_wishlist('{credential}',2)")
        read = lambda: json.loads(scalar(server_sql + f"select read_free_wishlist('{slug}')"))['items'][0]['price']
        assert read() is None
        for bad in [-1, 1000000001, 'not a number']:
            denied(server_sql + write(3, bad))
        sql(server_sql + write(3, 129950))
        assert read() == 129950
        denied(server_sql + write(3, None))
        sql(server_sql + f"select set_free_wishlist_appearance('{credential}',4,'wishfully','minimal','gallery',false,true)")
        assert read() is None
        assert json.loads(scalar(server_sql + f"select read_owned_free_wishlist('{credential}')"))['items'][0]['price'] == 129950
        sql(server_sql + write(5, None))
        sql(server_sql + f"select set_free_wishlist_appearance('{credential}',6,'wishfully','minimal','gallery',true,true)")
        assert read() is None
        sql(server_sql + write(7, 0))
        assert read() == 0
        print('PASS: optional budgets, private drafts, numeric bounds, stale/unauthorized writes, hidden public amounts and explicit zero')
    finally:
        if wid:
            sql(f"delete from free_wishlists where id='{wid}'")
        sql(f"delete from free_wishlist_tombstones where slug='{slug}'")
