"""Account-free wishlist boundaries, invoked by the existing disposable DB suite."""
import concurrent.futures
import json
import uuid

def verify_free_wishlists(sql, scalar, denied, key, owner_sql, server_sql):
    slug, other_slug = [uuid.uuid4().hex + 'aaaa' for _ in range(2)]
    credential, other_credential = key(slug), key(other_slug)
    gift, other_gift = [str(uuid.uuid4()) for _ in range(2)]
    ids, reports = [], []
    patch = json.dumps(dict(name='Wishlist-only gift', price=12345, quantity=1, variant='', url='https://example.test/gift', description='A gift idea', notes=''))
    def create(s, c):
        return scalar(server_sql+f"select create_free_wishlist('{s}','{c}','Christmas wishes','A few ideas');")
    def write(c, revision, item, remove=False):
        return server_sql+f"select write_free_wishlist_item('{c}',{revision},'{item}','{patch}',{str(remove).lower()});"
    try:
        wid = create(slug, credential); ids.append(wid)
        other_id = create(other_slug, other_credential); ids.append(other_id)
        assert create(slug, credential)==wid
        expiry = scalar(f"select expires_at from free_wishlists where id='{wid}'")
        assert scalar(f"select expires_at-created_at=interval '30 days' from free_wishlists where id='{wid}'")=='t'
        for role in ['set role anon;', owner_sql]:
            denied(role+'select * from free_wishlists;')
            denied(role+'select * from free_wishlist_items;')
            denied(role+'select * from free_wishlist_images;')
            denied(role+f"select read_free_wishlist('{slug}');")
            denied(role+f"select read_owned_free_wishlist('{credential}');")
            denied(role+write(credential,1,gift).removeprefix(server_sql))
        assert scalar(server_sql+f"select read_owned_free_wishlist('{key('invalid')}') is null")=='t'
        sql(write(credential,1,gift))
        sql(write(other_credential,1,other_gift))
        denied(write(credential,1,gift))
        denied(write(other_credential,2,gift))
        denied(write(other_credential,2,gift,True))
        public = scalar(server_sql+f"select read_free_wishlist('{slug}')")
        assert 'Wishlist-only gift' in public and credential not in public
        assert 'management_hash' not in public and 'reserved' not in public
        assert scalar(f"select count(*) from free_wishlist_items where wishlist_id='{wid}'")=='1'
        denied(server_sql+f"select reserve_gift_v2('{slug}','{gift}',1,'{key('session')}','{key('reservation')}','');")
        sql(server_sql+f"select edit_free_wishlist('{credential}',2,'Updated','Same hosting clock');")
        assert scalar(f"select expires_at from free_wishlists where id='{wid}'")==expiry
        denied(server_sql+f"select edit_free_wishlist('{credential}',2,'Stale','');")
        def add(_): return sql(write(credential,'null',str(uuid.uuid4())),ok=False).returncode
        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
            outcomes=list(pool.map(add,range(40)))
        assert outcomes.count(0)==9
        assert scalar(f"select count(*) from free_wishlist_items where wishlist_id='{wid}'")=='10'
        rev=int(scalar(f"select revision from free_wishlists where id='{wid}'"))
        path=f'{wid}/{uuid.uuid4()}.webp'
        denied(server_sql+f"select reserve_free_wishlist_image('{other_credential}',2,'{gift}','{path}');")
        mid=scalar(server_sql+f"select reserve_free_wishlist_image('{credential}',{rev},'{gift}','{path}');")
        denied(server_sql+f"select finish_free_wishlist_image('{other_credential}',2,'{gift}','{mid}');")
        assert scalar(f"select image_id is null from free_wishlist_items where id='{gift}'")=='t'
        sql(server_sql+f"select finish_free_wishlist_image('{credential}',{rev},'{gift}','{mid}');")
        assert scalar(f"select image_id from free_wishlist_items where id='{gift}'")==mid
        sql(server_sql+f"select finish_free_wishlist_image('{credential}',{rev+1},'{gift}',null);")
        assert scalar(f"select item_id is null from free_wishlist_images where id='{mid}'")=='t'
        rev+=2
        pending=scalar(server_sql+f"select reserve_free_wishlist_image('{credential}',{rev},'{gift}','{wid}/{uuid.uuid4()}.webp');")
        sql(f"update free_wishlist_images set created_at=now()-interval '2 hours' where id='{pending}';")
        sql(server_sql+'select cleanup_free_wishlists();')
        assert scalar(f"select item_id is null from free_wishlist_images where id='{pending}'")=='t'
        sql(write(credential,rev,gift,True))
        assert scalar(f"select count(*) from free_wishlist_items where id='{gift}'")=='0'
        # Reporting alone cannot change the wishlist. Blocking requires the existing service-only admin path.
        report=scalar(f"insert into reports(free_wishlist_id,reason) values('{other_id}','Fixture report') returning id;")
        reports.append(report)
        assert scalar(server_sql+f"select read_free_wishlist('{other_slug}') is not null")=='t'
        denied(owner_sql+f"select moderate_report('{report}',true,null);")
        sql(server_sql+f"select moderate_report('{report}',true,null);")
        assert scalar(server_sql+f"select read_free_wishlist('{other_slug}') is null")=='t'
        assert scalar(server_sql+f"select read_owned_free_wishlist('{other_credential}') is null")=='t'
        denied(write(other_credential,3,other_gift))
        # Delete is credential-authorized and cannot leave a reusable public link.
        denied(server_sql+f"select delete_free_wishlist('{key('invalid')}',{rev+1});")
        denied(server_sql+f"select delete_free_wishlist('{credential}');")
        denied(server_sql+f"select delete_free_wishlist('{credential}',null);")
        denied(server_sql+f"select delete_free_wishlist('{credential}',{rev});")
        for role in ['set role anon;', owner_sql]:
            denied(role+f"select delete_free_wishlist('{credential}',{rev+1});")
        sql(server_sql+f"select delete_free_wishlist('{credential}',{rev+1});")
        assert scalar(server_sql+f"select read_free_wishlist('{slug}') is null")=='t'
        denied(server_sql+f"select create_free_wishlist('{slug}','{credential}','Reused','');")
        sql(f"update free_wishlists set blocked_at=null,expires_at=now()-interval '1 second' where id='{other_id}';")
        assert scalar(server_sql+f"select read_free_wishlist('{other_slug}') is null")=='t'
        denied(write(other_credential,'null',other_gift))
        sql(server_sql+'select cleanup_free_wishlists();')
        assert scalar(f"select count(*) from free_wishlists where id='{other_id}'")=='0'
        assert scalar(f"select count(*) from free_wishlist_tombstones where slug in ('{slug}','{other_slug}')")=='2'
        print('PASS: free wishlist private credentials, read-only projections, CRUD, stale-write rejection, atomic 10-gift quota, photo ownership, moderation, expiration and deletion')
    finally:
        for wid in ids:
            sql(f"delete from audit where resource='{wid}';delete from free_wishlists where id='{wid}';delete from free_wishlist_images where path like '{wid}/%';")
        for report in reports: sql(f"delete from reports where id='{report}';")
        sql(f"delete from free_wishlist_tombstones where slug in ('{slug}','{other_slug}');")
