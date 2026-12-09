"""Real draft/publication, media isolation and concurrent publish checks."""
import concurrent.futures
import json
import uuid


def verify_wishlist_publication(sql, scalar, denied, key, server_sql):
    slug = uuid.uuid4().hex + 'aaaa'
    legacy_slug = uuid.uuid4().hex + 'aaaa'
    credential = key(slug)
    wid = legacy = None
    try:
        legacy = scalar(server_sql + f"select create_free_wishlist('{legacy_slug}','{key(legacy_slug)}','Legacy','');")
        assert scalar(server_sql + f"select read_free_wishlist('{legacy_slug}') is not null") == 't'
        wid = scalar(server_sql + f"select create_free_wishlist('{slug}','{credential}','Private draft','',null,true);")
        expiry = scalar(f"select expires_at from free_wishlists where id='{wid}'")
        assert scalar(server_sql + f"select read_free_wishlist('{slug}') is null") == 't'
        assert scalar(server_sql + f"select read_owned_free_wishlist('{credential}')->>'title'") == 'Private draft'
        publish = lambda revision, secret=credential: f"select publish_free_wishlist('{secret}',{revision});"
        denied(server_sql + publish(1))
        gift = str(uuid.uuid4())
        patch = json.dumps(dict(kind='item', name='Draft gift', price=10000, quantity=1, variant='', url='', description='', notes=''))
        sql(server_sql + f"select write_free_wishlist_item('{credential}',1,'{gift}','{patch}');")
        media = scalar(server_sql + f"select reserve_free_wishlist_image('{credential}',2,'{gift}','{wid}/{uuid.uuid4()}.webp');")
        sql(server_sql + f"select finish_free_wishlist_image('{credential}',2,'{gift}','{media}');")
        assert scalar(server_sql + f"select read_free_wishlist_image('{media}') is null") == 't'
        assert scalar(server_sql + f"select read_owned_free_wishlist_image('{media}','{credential}') is not null") == 't'
        assert scalar(server_sql + f"select read_owned_free_wishlist_image('{media}','{key('wrong')}') is null") == 't'
        for role in ['anon', 'authenticated']:
            for query in [publish(3), f"select free_wishlist_publicly_available('{wid}')", f"select free_wishlist_image_view('{media}')", f"select read_owned_free_wishlist_image('{media}','{credential}')"]:
                denied(f'set role {role};' + query)
        for revision, secret in [('null', credential), ('0', credential), ('2', credential), ('3', key('wrong'))]:
            denied(server_sql + publish(revision, secret))
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            results = list(pool.map(lambda _: sql(server_sql + publish(3), ok=False).returncode, range(8)))
        assert results == [0] * 8
        assert scalar(f"select revision from free_wishlists where id='{wid}'") == '4'
        published = scalar(f"select published_at from free_wishlists where id='{wid}'")
        sql(server_sql + publish(3))
        assert scalar(f"select published_at from free_wishlists where id='{wid}'") == published
        assert scalar(f"select expires_at from free_wishlists where id='{wid}'") == expiry
        assert scalar(server_sql + f"select read_free_wishlist('{slug}') is not null") == 't'
        assert scalar(server_sql + f"select read_free_wishlist_image('{media}') is not null") == 't'
        sql(f"update free_wishlists set blocked_at=now() where id='{wid}'")
        assert scalar(server_sql + f"select read_free_wishlist_image('{media}') is null") == 't'
        assert scalar(server_sql + f"select read_owned_free_wishlist_image('{media}','{credential}') is null") == 't'
        denied(server_sql + publish(4))
        sql(f"update free_wishlists set blocked_at=null,expires_at=now()-interval '1 second' where id='{wid}'")
        denied(server_sql + publish(4))
        assert scalar(server_sql + f"select read_free_wishlist('{slug}') is null") == 't'
        print('PASS: private drafts and photos, service-only grants, legacy links, bounded publication, concurrent retries, unchanged expiry and blocked/expired access')
    finally:
        for value in [wid, legacy]:
            if value:
                sql(f"delete from free_wishlists where id='{value}';delete from free_wishlist_images where path like '{value}/%';")
        sql(f"delete from free_wishlist_tombstones where slug in ('{slug}','{legacy_slug}');")
