"""Display names and source navigation retain authorization/privacy boundaries."""
import json
import uuid

def verify_wishlist_display_names(sql, scalar, denied, key, server_sql):
    slugs = [uuid.uuid4().hex + 'aaaa' for _ in range(3)]
    creds = [key(slug) for slug in slugs]
    ids = []
    try:
        ids.append(scalar(server_sql + f"select create_free_wishlist('{slugs[0]}','{creds[0]}','Original','',null,false,'Asther');"))
        ids.append(scalar(server_sql + f"select create_free_wishlist('{slugs[1]}','{creds[1]}','New','',null,true,'Alex','{slugs[0]}');"))
        read = lambda i: json.loads(scalar(server_sql + f"select read_owned_free_wishlist('{creds[i]}')"))
        assert read(1)['source_slug'] == slugs[0]
        public = json.loads(scalar(server_sql + f"select read_free_wishlist('{slugs[0]}')"))
        assert public['display_name'] == 'Asther' and 'source_slug' not in public
        assert scalar(server_sql + f"select read_free_wishlist('{slugs[1]}') is null") == 't'
        for role in ['anon','authenticated']:
            denied(f"set role {role}; select edit_free_wishlist('{creds[1]}',1,'Title','','Bad');")
            denied(f"set role {role}; select create_free_wishlist('{slugs[2]}','{creds[2]}','Title','',null,true,'Bad');")
        denied(server_sql + f"select edit_free_wishlist('{key('wrong')}',1,'Title','','Bad');")
        denied(server_sql + f"select edit_free_wishlist('{creds[1]}',1,'Title','','{'a'*41}');")
        sql(server_sql + f"select edit_free_wishlist('{creds[1]}',1,'Title','','  Lex  ');")
        assert read(1)['display_name'] == 'Lex'
        denied(server_sql + f"select edit_free_wishlist('{creds[1]}',1,'Title','','Stale');")
        sql(server_sql + f"select edit_free_wishlist('{creds[1]}',2,'Title','');")
        assert read(1)['display_name'] == 'Lex'
        sql(server_sql + f"select edit_free_wishlist('{creds[1]}',3,'Title','','');")
        assert read(1)['display_name'] == ''
        ids.append(scalar(server_sql + f"select create_free_wishlist('{slugs[2]}','{creds[2]}','Third','',null,true,'','{slugs[1]}');"))
        assert read(2)['source_slug'] is None
        print('PASS: display name bounds, service-only mutations, stale/unauthorized denial, legacy compatibility, private source links and draft privacy')
    finally:
        for wid in reversed(ids): sql(f"delete from free_wishlists where id='{wid}'")
        for slug in slugs: sql(f"delete from free_wishlist_tombstones where slug='{slug}'")
