"""Account-only unique links preserve publication, lifecycle and media privacy."""
import concurrent.futures
import json
import uuid


def verify_wishlist_links(sql, scalar, denied, key, server_sql):
    users = [str(uuid.uuid4()) for _ in range(3)]
    ids, credentials, tokens = [], [], []
    prefix = 'test-' + uuid.uuid4().hex[:14]
    names = [prefix + suffix for suffix in ['-one', '-two', '-race', '-other']]
    try:
        for i, user in enumerate(users):
            confirmed = 'null' if i == 2 else 'now()'
            sql(f"insert into auth.users(id,email,email_confirmed_at) values('{user}','{user}@example.test',{confirmed});")
        for i in range(4):
            token = uuid.uuid4().hex + 'aaaa'
            tokens.append(token)
            credentials.append(key(token))
            owner = f"'{users[i % 2]}'" if i < 3 else 'null'
            ids.append(scalar(server_sql + f"select create_free_wishlist('{token}','{key(token)}','Custom link fixture','',{owner},true);"))
        def claim(index, name, owner=None, revision='1'):
            actor = 'null' if owner == 'null' else "'" + (owner or users[index % 2]) + "'"
            return f"select claim_free_wishlist_link('{ids[index]}',{actor},{revision},'{name}');"
        def result(index, name, **kwargs): return scalar(server_sql + claim(index, name, **kwargs))
        assert result(0, names[0], owner='null') == 'unavailable'
        assert result(0, names[0], owner=users[1]) == 'unavailable'
        assert result(0, names[0], owner=users[2]) == 'unavailable'
        assert result(3, names[0], owner=users[0]) == 'unavailable'
        for name in ['login', 'privacy', 'wishfully', 'Abc', 'x', 'a--b', 'a/b', 'a' * 31]:
            assert result(0, name) == 'invalid'
        for rev in ['null', '0', '99']:
            assert result(0, names[0], revision=rev) == 'stale'
        for role in ['anon', 'authenticated']:
            denied(f'set role {role};' + claim(0, names[0]))
            denied(f"set role {role};select * from free_wishlist_links;")
            denied(f"set role {role};select read_free_wishlist_link('{names[0]}');")
        expiry = scalar(f"select expires_at from free_wishlists where id='{ids[0]}'")
        assert result(0, names[0]) == 'saved'
        assert result(0, names[0]) == 'saved'  # Retry is idempotent, even with the original revision.
        assert result(0, names[1], revision='2') == 'locked'
        assert result(1, names[0]) == 'taken'
        assert scalar(f"select revision from free_wishlists where id='{ids[0]}'") == '2'
        assert scalar(f"select expires_at from free_wishlists where id='{ids[0]}'") == expiry
        assert scalar(server_sql + f"select read_owned_free_wishlist('{credentials[0]}')->>'custom_slug'") == names[0]
        assert scalar(server_sql + f"select read_free_wishlist_link('{names[0]}') is null") == 't'
        patch = json.dumps(dict(name='Private budget gift',kind='item',price=35000,quantity=1,variant='',url='',description='',notes=''))
        sql(server_sql + f"select write_free_wishlist_item('{credentials[0]}',2,'{uuid.uuid4()}','{patch}',false);")
        sql(server_sql + f"select publish_free_wishlist('{credentials[0]}',3);")
        sql(f"update free_wishlists set show_prices=false where id='{ids[0]}'")
        public = json.loads(scalar(server_sql + f"select read_free_wishlist_link('{names[0]}');"))
        old = json.loads(scalar(server_sql + f"select read_free_wishlist('{tokens[0]}');"))
        assert public == old and public['items'][0]['price'] is None
        for private in ['owner_id', 'management_hash', 'account_linked']:
            assert private not in public
        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
            outcomes = list(pool.map(lambda i: result(i, names[2]), [1, 2]))
        assert sorted(outcomes) == ['saved', 'taken']
        sql(f"update free_wishlists set blocked_at=now() where id='{ids[0]}'")
        assert scalar(server_sql + f"select read_free_wishlist_link('{names[0]}') is null") == 't'
        assert result(0, names[0]) == 'unavailable'
        sql(f"update free_wishlists set blocked_at=null,expires_at=now()-interval '1 second' where id='{ids[0]}'")
        assert scalar(server_sql + f"select read_free_wishlist_link('{names[0]}') is null") == 't'
        assert result(0, names[0]) == 'unavailable'
        sql(f"delete from free_wishlists where id='{ids[0]}'")
        assert scalar(f"select wishlist_id is null from free_wishlist_links where slug='{names[0]}'") == 't'
        assert scalar(server_sql + f"select read_free_wishlist_link('{names[0]}') is null") == 't'
        loser = 1 if outcomes[0] == 'taken' else 2
        assert result(loser, names[0]) == 'taken'
        print('PASS: custom links require an active owner, reject reserved names, serialize uniqueness, retain retired names and preserve public privacy/expiry')
    finally:
        for wid in ids: sql(f"delete from free_wishlists where id='{wid}'")
        for user in users: sql(f"delete from auth.users where id='{user}'")
        sql(f"delete from free_wishlist_links where slug like '{prefix}%'")
        for token in tokens: sql(f"delete from free_wishlist_tombstones where slug='{token}'")
