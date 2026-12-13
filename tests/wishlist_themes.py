"""Palette persistence, projection, privileges and concurrent-write boundaries."""
import concurrent.futures
import json
import uuid


def verify_wishlist_themes(sql, scalar, denied, key, server_sql):
    slug = uuid.uuid4().hex + 'aaaa'
    credential = key(slug)
    wid = None
    account = str(uuid.uuid4())
    try:
        wid = scalar(server_sql + f"select create_free_wishlist('{slug}','{credential}','Theme fixture','');")
        expiry = scalar(f"select expires_at from free_wishlists where id='{wid}'")
        revision = lambda: scalar(f"select revision from free_wishlists where id='{wid}'")
        def write(theme, rev=None, secret=credential, cover="minimal", layout="gallery", prices="true", goals="true"):
            return f"select set_free_wishlist_appearance('{secret}',{rev or revision()},'{theme}','{cover}','{layout}',{prices},{goals});"
        assert scalar(server_sql + f"select read_free_wishlist('{slug}')->>'theme'") == 'wishfully'
        assert scalar(server_sql + f"select read_owned_free_wishlist('{credential}')->>'cover'") == 'minimal'
        # Exactly one account-free design. Both setter overloads enforce it,
        # including attempts to re-save an older exclusive appearance.
        for cover in ['gifts', 'hearts', 'keepsake', 'journal', 'evening']:
            denied(server_sql + write('sage', cover=cover))
            denied(server_sql + f"select set_free_wishlist_appearance('{credential}',{revision()},'sage','{cover}','list');")
        before = revision()
        sql(f"update free_wishlists set cover='keepsake' where id='{wid}'")
        assert json.loads(scalar(server_sql + f"select read_free_wishlist('{slug}')"))['cover'] == 'keepsake'
        denied(server_sql + write('sage', cover='keepsake'))
        assert revision() == before
        for theme in ['wishfully', 'ocean', 'sage', 'lilac', 'sunshine', 'clay']:
            sql(server_sql + write(theme, cover='minimal'))
        denied(server_sql + write('sage', cover='keepsake'))
        sql(f"insert into auth.users(id,email,email_confirmed_at) values('{account}','{account}@example.test',now());")
        sql(server_sql + f"select claim_free_wishlist('{credential}','{account}');")
        for theme in ['ocean', 'sage', 'lilac', 'sunshine', 'clay', 'wishfully']:
            for cover in ['gifts', 'hearts', 'minimal', 'keepsake', 'journal', 'evening']:
                for layout in ['gallery', 'list']:
                    sql(server_sql + write(theme, cover=cover, layout=layout))
                    for read in [f"read_free_wishlist('{slug}')", f"read_owned_free_wishlist('{credential}')"]:
                        result = json.loads(scalar(server_sql + f"select {read}"))
                        assert (result['theme'], result['cover'], result['layout']) == (theme, cover, "gallery")
        denied(server_sql + write('sage', cover='url(example.test)'))
        denied(server_sql + write('sage', layout='custom-css'))
        denied(server_sql + f"select set_free_wishlist_appearance('{credential}',{revision()},'sage',null,'list');")
        # Hidden amounts are absent even from public JSON, but remain recoverable by the owner.
        gifts = [str(uuid.uuid4()), str(uuid.uuid4())]
        for gift, kind, amount in zip(gifts, ['item', 'cash'], [123456, 987654]):
            patch = json.dumps(dict(name='Amount fixture', kind=kind, price=amount, quantity=1, variant='', url='', description='', notes=''))
            sql(server_sql + f"select write_free_wishlist_item('{credential}',{revision()},'{gift}','{patch}',false);")
        for prices, goals in [('true', 'true'), ('false', 'true'), ('true', 'false'), ('false', 'false')]:
            sql(server_sql + write('sage', prices=prices, goals=goals))
            public_items = json.loads(scalar(server_sql + f"select read_free_wishlist('{slug}')"))['items']
            amounts = {item['kind']: item['price'] for item in public_items}
            assert amounts == {'item': 123456 if prices == 'true' else None, 'cash': 987654 if goals == 'true' else None}
            owned = json.loads(scalar(server_sql + f"select read_owned_free_wishlist('{credential}')"))['items']
            assert {item['kind']: item['price'] for item in owned} == {'item': 123456, 'cash': 987654}
        denied(server_sql + write('sage', prices='null'))
        denied(server_sql + write('sage', goals='null'))
        # The legacy setter must preserve intentionally hidden amounts.
        sql(server_sql + f"select set_free_wishlist_appearance('{credential}',{revision()},'ocean','minimal','list');")
        assert scalar(f"select not show_prices and not show_goals from free_wishlists where id='{wid}'") == 't'
        for theme in ['not-a-theme', '#ffffff', 'url(example.test)', '__proto__']:
            denied(server_sql + write(theme))
        denied(server_sql + write('sage', secret=key('wrong')))
        denied(server_sql + write('sage', rev='null'))
        denied(server_sql + write('sage', rev='0'))
        for role in ['anon', 'authenticated']:
            denied(f'set role {role};' + write('sage'))
            denied(f"set role {role};update free_wishlists set theme='sage' where id='{wid}';")
        rev = revision()
        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(lambda theme: sql(server_sql + write(theme, rev), ok=False).returncode, ['ocean', 'sage']))
        assert results.count(0) == 1
        denied(server_sql + write('clay', rev))
        public = json.loads(scalar(server_sql + f"select read_free_wishlist('{slug}')"))
        assert 'management_hash' not in public and 'owner_id' not in public
        assert scalar(f"select expires_at from free_wishlists where id='{wid}'") == expiry
        sql(f"update free_wishlists set blocked_at=now() where id='{wid}';")
        denied(server_sql + write('clay'))
        sql(f"update free_wishlists set blocked_at=null, expires_at=now()-interval '1 second' where id='{wid}';")
        denied(server_sql + write('clay'))
        assert scalar(server_sql + f"select read_free_wishlist('{slug}') is null") == 't'
        print('PASS: all 72 wishlist appearances, independent amount privacy, public/editor projection, privileges, concurrent/stale writes and lifecycle')
    finally:
        if wid:
            sql(f"delete from free_wishlists where id='{wid}';delete from free_wishlist_tombstones where slug='{slug}';")
        sql(f"delete from auth.users where id='{account}';")
