-- Uji RLS BiteBox. Jalankan sebagai superuser di database uji (setelah shim + migrasi).
-- Setiap tes menjalankan pernyataan sebagai role 'authenticated' dengan user tertentu.
create schema if not exists tt;
create table if not exists tt.results (n serial, name text, ok boolean, detail text);
truncate tt.results;

create or replace function tt.chk(p_name text, p_uid uuid, p_role text, p_sql text, p_expect text)
returns void language plpgsql as $$
declare cnt bigint; errtxt text; got text;
begin
  begin
    execute format('set local role %I', p_role);
    perform set_config('request.jwt.claim.sub', coalesce(p_uid::text, ''), true);
    if p_sql ~* '^\s*(select|with)' then
      execute 'select count(*) from (' || p_sql || ') q' into cnt;
    else
      execute p_sql; get diagnostics cnt = row_count;
    end if;
    got := 'n:' || cnt;
  exception when others then
    got := 'error';
    errtxt := sqlerrm;
  end;
  reset role;
  insert into tt.results(name, ok, detail) values (p_name, got = p_expect, 'expect=' || p_expect || ' got=' || got || coalesce(' (' || errtxt || ')', ''));
end $$;

-- ---------- data uji (sebagai superuser) ----------
truncate auth.users cascade;
insert into auth.users (id, email) values
 ('a0000000-0000-0000-0000-00000000000a','a@x'),('b0000000-0000-0000-0000-00000000000b','b@x'),
 ('c0000000-0000-0000-0000-00000000000c','c@x'),('d0000000-0000-0000-0000-00000000000d','d@x');
insert into public.profiles (id, username, display_name) values
 ('a0000000-0000-0000-0000-00000000000a','usera','A'),('b0000000-0000-0000-0000-00000000000b','userb','B'),
 ('c0000000-0000-0000-0000-00000000000c','userc','C'),('d0000000-0000-0000-0000-00000000000d','userd','D');
-- A<->B saling follow (teman). A->C satu arah. D tidak ikut siapa pun.
insert into public.follows values
 ('a0000000-0000-0000-0000-00000000000a','b0000000-0000-0000-0000-00000000000b'),
 ('b0000000-0000-0000-0000-00000000000b','a0000000-0000-0000-0000-00000000000a'),
 ('a0000000-0000-0000-0000-00000000000a','c0000000-0000-0000-0000-00000000000c');

insert into public.restaurants (id, osm_type, osm_id, name, source, import_area_id, area, lat, lng, category) values
 ('11111111-1111-1111-1111-111111111111','node',1,'Warung Nasi Sari Rasa','osm',1,'Bandung',-6.9147,107.6098,'Rumah Makan Sunda');
insert into public.restaurants (id, name, source, created_by, created_at) values
 ('22222222-2222-2222-2222-222222222222','Kedai Milik A','user','a0000000-0000-0000-0000-00000000000a', now() - interval '3 days');

insert into public.diary_entries (id, user_id, title, visibility, images) values
 ('e0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-00000000000a','publik','public', '{"a0000000-0000-0000-0000-00000000000a/pub.jpg"}'),
 ('e0000000-0000-0000-0000-000000000002','a0000000-0000-0000-0000-00000000000a','teman','friends_only','{"a0000000-0000-0000-0000-00000000000a/fr.jpg"}'),
 ('e0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-00000000000a','privat','private','{"a0000000-0000-0000-0000-00000000000a/pr.jpg"}');
insert into storage.objects (bucket_id, name) values
 ('diary-photos','a0000000-0000-0000-0000-00000000000a/pub.jpg'),
 ('diary-photos','a0000000-0000-0000-0000-00000000000a/fr.jpg'),
 ('diary-photos','a0000000-0000-0000-0000-00000000000a/pr.jpg');
insert into public.reviews (id, restaurant_id, user_id, rating, ordered_dishes, tags, price_tier, spice_level, vibes) values
 ('f0000000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','a0000000-0000-0000-0000-00000000000a',5,'{Nasi Liwet,Es Teh}','{Gurih,Budget}','$','Sedang','{Ramean}'),
 ('f0000000-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111','b0000000-0000-0000-0000-00000000000b',4,'{Nasi Liwet}','{Gurih}','$','Sedang','{Keluarga,Ramean}');
insert into public.taste_profiles (user_id, tags) values ('a0000000-0000-0000-0000-00000000000a','{Spicy}');

-- ---------- tes ----------
select tt.chk('A melihat 3 diary sendiri', 'a0000000-0000-0000-0000-00000000000a','authenticated','select 1 from public.diary_entries','n:3');
select tt.chk('B (teman) melihat public + friends_only', 'b0000000-0000-0000-0000-00000000000b','authenticated','select 1 from public.diary_entries','n:2');
select tt.chk('C (hanya diikuti A, tidak saling) hanya lihat public', 'c0000000-0000-0000-0000-00000000000c','authenticated','select 1 from public.diary_entries','n:1');
select tt.chk('D (asing) hanya lihat public', 'd0000000-0000-0000-0000-00000000000d','authenticated','select 1 from public.diary_entries','n:1');
select tt.chk('C tidak bisa buka diary friends_only lewat id langsung', 'c0000000-0000-0000-0000-00000000000c','authenticated',$$select 1 from public.diary_entries where id='e0000000-0000-0000-0000-000000000002'$$,'n:0');
select tt.chk('B tidak bisa buka diary private', 'b0000000-0000-0000-0000-00000000000b','authenticated',$$select 1 from public.diary_entries where id='e0000000-0000-0000-0000-000000000003'$$,'n:0');
select tt.chk('B tidak bisa ubah diary A', 'b0000000-0000-0000-0000-00000000000b','authenticated',$$update public.diary_entries set title='x' where id='e0000000-0000-0000-0000-000000000001'$$,'n:0');
select tt.chk('B tidak bisa hapus diary A', 'b0000000-0000-0000-0000-00000000000b','authenticated',$$delete from public.diary_entries where id='e0000000-0000-0000-0000-000000000001'$$,'n:0');
select tt.chk('D tidak bisa hapus review A', 'd0000000-0000-0000-0000-00000000000d','authenticated',$$delete from public.reviews where user_id='a0000000-0000-0000-0000-00000000000a'$$,'n:0');
select tt.chk('D tidak bisa menulis review atas nama A', 'd0000000-0000-0000-0000-00000000000d','authenticated',$$insert into public.reviews(restaurant_id,user_id,rating) values ('22222222-2222-2222-2222-222222222222','a0000000-0000-0000-0000-00000000000a',3)$$,'error');
select tt.chk('A tidak bisa mengubah restoran OSM', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$update public.restaurants set name='hack' where id='11111111-1111-1111-1111-111111111111'$$,'n:0');
select tt.chk('A tidak bisa menghapus restoran (tidak ada policy delete)', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$delete from public.restaurants where id='22222222-2222-2222-2222-222222222222'$$,'n:0');
select tt.chk('A tidak bisa insert restoran source=osm', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.restaurants(osm_type,osm_id,name,source) values ('node',99,'palsu','osm')$$,'error');
select tt.chk('A tidak bisa insert restoran atas nama B', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.restaurants(name,source,created_by) values ('x','user','b0000000-0000-0000-0000-00000000000b')$$,'error');
select tt.chk('A mengubah nama restoran miliknya', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$update public.restaurants set name='Kedai A Baru' where id='22222222-2222-2222-2222-222222222222'$$,'n:1');
select tt.chk('A tidak bisa mengubah source restoran miliknya', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$update public.restaurants set source='osm' where id='22222222-2222-2222-2222-222222222222'$$,'error');
select tt.chk('A tidak bisa memindahkan kepemilikan restoran', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$update public.restaurants set created_by='b0000000-0000-0000-0000-00000000000b' where id='22222222-2222-2222-2222-222222222222'$$,'error');
select tt.chk('B tidak bisa mengubah restoran milik A', 'b0000000-0000-0000-0000-00000000000b','authenticated',$$update public.restaurants set name='x' where id='22222222-2222-2222-2222-222222222222'$$,'n:0');
select tt.chk('A tambah restoran baru #2', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.restaurants(name,source,created_by) values ('R2','user','a0000000-0000-0000-0000-00000000000a')$$,'n:1');
select tt.chk('A tambah restoran baru #3', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.restaurants(name,source,created_by) values ('R3','user','a0000000-0000-0000-0000-00000000000a')$$,'n:1');
select tt.chk('A tambah restoran baru #4', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.restaurants(name,source,created_by) values ('R4','user','a0000000-0000-0000-0000-00000000000a')$$,'n:1');
select tt.chk('A tambah restoran baru #5', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.restaurants(name,source,created_by) values ('R5','user','a0000000-0000-0000-0000-00000000000a')$$,'n:1');
select tt.chk('A tambah restoran ke-5 dalam 24 jam masih boleh', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.restaurants(name,source,created_by) values ('R5b','user','a0000000-0000-0000-0000-00000000000a')$$,'n:1');
select tt.chk('A tambah restoran ke-6 dalam 24 jam ditolak (batas harian)', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.restaurants(name,source,created_by) values ('R6','user','a0000000-0000-0000-0000-00000000000a')$$,'error');
select tt.chk('B balas diary friends_only A', 'b0000000-0000-0000-0000-00000000000b','authenticated',$$insert into public.replies(user_id,diary_id,text) values ('b0000000-0000-0000-0000-00000000000b','e0000000-0000-0000-0000-000000000002','hi')$$,'n:1');
select tt.chk('C tidak bisa membalas diary friends_only A', 'c0000000-0000-0000-0000-00000000000c','authenticated',$$insert into public.replies(user_id,diary_id,text) values ('c0000000-0000-0000-0000-00000000000c','e0000000-0000-0000-0000-000000000002','hi')$$,'error');
select tt.chk('B tidak bisa membalas diary private A', 'b0000000-0000-0000-0000-00000000000b','authenticated',$$insert into public.replies(user_id,diary_id,text) values ('b0000000-0000-0000-0000-00000000000b','e0000000-0000-0000-0000-000000000003','hi')$$,'error');
select tt.chk('C tidak melihat balasan diary friends_only', 'c0000000-0000-0000-0000-00000000000c','authenticated','select 1 from public.replies','n:0');
select tt.chk('B melihat balasan diary friends_only', 'b0000000-0000-0000-0000-00000000000b','authenticated','select 1 from public.replies','n:1');
select tt.chk('Balasan tanpa induk ditolak', 'b0000000-0000-0000-0000-00000000000b','authenticated',$$insert into public.replies(user_id,text) values ('b0000000-0000-0000-0000-00000000000b','hi')$$,'error');
select tt.chk('B tidak bisa follow atas nama A', 'b0000000-0000-0000-0000-00000000000b','authenticated',$$insert into public.follows values ('a0000000-0000-0000-0000-00000000000a','d0000000-0000-0000-0000-00000000000d')$$,'error');
select tt.chk('D follow A', 'd0000000-0000-0000-0000-00000000000d','authenticated',$$insert into public.follows values ('d0000000-0000-0000-0000-00000000000d','a0000000-0000-0000-0000-00000000000a')$$,'n:1');
select tt.chk('D tidak bisa follow diri sendiri', 'd0000000-0000-0000-0000-00000000000d','authenticated',$$insert into public.follows values ('d0000000-0000-0000-0000-00000000000d','d0000000-0000-0000-0000-00000000000d')$$,'error');
select tt.chk('B melihat taste A (saling follow)', 'b0000000-0000-0000-0000-00000000000b','authenticated','select 1 from public.taste_profiles','n:1');
select tt.chk('C tidak melihat taste A', 'c0000000-0000-0000-0000-00000000000c','authenticated','select 1 from public.taste_profiles','n:0');
select tt.chk('anon tidak bisa baca profiles', null,'anon','select 1 from public.profiles','error');
select tt.chk('anon tidak bisa baca restoran', null,'anon','select 1 from public.restaurants','error');
select tt.chk('anon tidak bisa baca view statistik', null,'anon','select 1 from public.restaurants_with_stats','error');
select tt.chk('User tidak bisa mengubah profil orang lain', 'b0000000-0000-0000-0000-00000000000b','authenticated',$$update public.profiles set bio='x' where id='a0000000-0000-0000-0000-00000000000a'$$,'n:0');
select tt.chk('User mengubah profilnya sendiri', 'b0000000-0000-0000-0000-00000000000b','authenticated',$$update public.profiles set bio='halo' where id='b0000000-0000-0000-0000-00000000000b'$$,'n:1');
select tt.chk('User tidak bisa insert profil langsung', 'd0000000-0000-0000-0000-00000000000d','authenticated',$$insert into public.profiles(id,username,display_name) values (gen_random_uuid(),'hax','x')$$,'error');

-- rencana grup
select tt.chk('A membuat rencana', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.group_plans(id,creator_id,title) values ('99999999-9999-9999-9999-999999999999','a0000000-0000-0000-0000-00000000000a','Jumat')$$,'n:1');
select tt.chk('Pembuat otomatis jadi anggota', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$select 1 from public.plan_members where plan_id='99999999-9999-9999-9999-999999999999'$$,'n:1');
select tt.chk('A mengundang B (teman)', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.plan_members values ('99999999-9999-9999-9999-999999999999','b0000000-0000-0000-0000-00000000000b')$$,'n:1');
select tt.chk('A tidak bisa mengundang C (bukan saling follow)', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.plan_members values ('99999999-9999-9999-9999-999999999999','c0000000-0000-0000-0000-00000000000c')$$,'error');
select tt.chk('B tidak bisa menambah anggota (bukan pembuat)', 'b0000000-0000-0000-0000-00000000000b','authenticated',$$insert into public.plan_members values ('99999999-9999-9999-9999-999999999999','d0000000-0000-0000-0000-00000000000d')$$,'error');
select tt.chk('A menambah opsi restoran', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.plan_options values ('99999999-9999-9999-9999-999999999999','11111111-1111-1111-1111-111111111111')$$,'n:1');
select tt.chk('D tidak melihat rencana', 'd0000000-0000-0000-0000-00000000000d','authenticated','select 1 from public.group_plans','n:0');
select tt.chk('B melihat rencana', 'b0000000-0000-0000-0000-00000000000b','authenticated','select 1 from public.group_plans','n:1');
select tt.chk('B vote', 'b0000000-0000-0000-0000-00000000000b','authenticated',$$insert into public.plan_votes(plan_id,restaurant_id,user_id) values ('99999999-9999-9999-9999-999999999999','11111111-1111-1111-1111-111111111111','b0000000-0000-0000-0000-00000000000b')$$,'n:1');
select tt.chk('B vote kedua kali ditolak (satu suara per rencana)', 'b0000000-0000-0000-0000-00000000000b','authenticated',$$insert into public.plan_votes(plan_id,restaurant_id,user_id) values ('99999999-9999-9999-9999-999999999999','11111111-1111-1111-1111-111111111111','b0000000-0000-0000-0000-00000000000b')$$,'error');
select tt.chk('D tidak bisa vote (bukan anggota)', 'd0000000-0000-0000-0000-00000000000d','authenticated',$$insert into public.plan_votes(plan_id,restaurant_id,user_id) values ('99999999-9999-9999-9999-999999999999','11111111-1111-1111-1111-111111111111','d0000000-0000-0000-0000-00000000000d')$$,'error');
select tt.chk('A tidak bisa vote atas nama B', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$update public.plan_votes set user_id='a0000000-0000-0000-0000-00000000000a' where user_id='b0000000-0000-0000-0000-00000000000b'$$,'n:0');
select tt.chk('D tidak melihat vote', 'd0000000-0000-0000-0000-00000000000d','authenticated','select 1 from public.plan_votes','n:0');
select tt.chk('Anggota share_taste: B melihat taste A via rencana', 'b0000000-0000-0000-0000-00000000000b','authenticated','select 1 from public.taste_profiles','n:1');

-- lists
insert into public.lists (id,user_id,name,is_public) values ('77777777-7777-7777-7777-777777777771','a0000000-0000-0000-0000-00000000000a','Privat',false),('77777777-7777-7777-7777-777777777772','a0000000-0000-0000-0000-00000000000a','Publik',true);
select tt.chk('D hanya lihat list publik', 'd0000000-0000-0000-0000-00000000000d','authenticated','select 1 from public.lists','n:1');
select tt.chk('D tidak bisa menambah item ke list publik milik A', 'd0000000-0000-0000-0000-00000000000d','authenticated',$$insert into public.list_items(list_id,restaurant_id) values ('77777777-7777-7777-7777-777777777772','11111111-1111-1111-1111-111111111111')$$,'error');
select tt.chk('A menambah item ke list-nya', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.list_items(list_id,restaurant_id) values ('77777777-7777-7777-7777-777777777771','11111111-1111-1111-1111-111111111111')$$,'n:1');
select tt.chk('D tidak melihat item list privat', 'd0000000-0000-0000-0000-00000000000d','authenticated','select 1 from public.list_items','n:0');

-- storage
select tt.chk('Storage: A upload ke foldernya', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into storage.objects(bucket_id,name) values ('diary-photos','a0000000-0000-0000-0000-00000000000a/baru.jpg')$$,'n:1');
select tt.chk('Storage: A tidak bisa upload ke folder B', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into storage.objects(bucket_id,name) values ('diary-photos','b0000000-0000-0000-0000-00000000000b/x.jpg')$$,'error');
select tt.chk('Storage: B (teman) lihat foto diary public + friends_only', 'b0000000-0000-0000-0000-00000000000b','authenticated',$$select 1 from storage.objects where bucket_id='diary-photos' and name like 'a0000000%'$$,'n:2');
select tt.chk('Storage: D (asing) hanya lihat foto diary public', 'd0000000-0000-0000-0000-00000000000d','authenticated',$$select 1 from storage.objects where bucket_id='diary-photos'$$,'n:1');

-- view, fungsi, constraint
select tt.chk('Stats: restoran OSM punya 2 review', 'd0000000-0000-0000-0000-00000000000d','authenticated',$$select 1 from public.restaurants_with_stats where id='11111111-1111-1111-1111-111111111111' and review_count=2 and avg_rating=4.5 and price_tier='$' and top_tags[1]='Gurih' and top_vibes[1]='Ramean'$$,'n:1');
select tt.chk('Stats: restoran tanpa review -> 0 / NULL', 'd0000000-0000-0000-0000-00000000000d','authenticated',$$select 1 from public.restaurants_with_stats where id='22222222-2222-2222-2222-222222222222' and review_count=0 and avg_rating is null and top_tags='{}'$$,'n:1');
select tt.chk('Dishes: Nasi Liwet 2 suara', 'd0000000-0000-0000-0000-00000000000d','authenticated',$$select 1 from public.restaurant_dishes where dish_name='Nasi Liwet' and votes=2$$,'n:1');
select tt.chk('Profile stats: A punya 2 pengikut (B dan D)', 'd0000000-0000-0000-0000-00000000000d','authenticated',$$select 1 from public.profile_stats where user_id='a0000000-0000-0000-0000-00000000000a' and followers_count=2 and following_count=2$$,'n:1');
select tt.chk('Cek duplikat: nama mirip + area', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$select 1 from public.find_similar_restaurants('Warung Nasi Sari Rasa','Bandung')$$,'n:1');
select tt.chk('Cek duplikat: salah ketik kecil', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$select 1 from public.find_similar_restaurants('Warung Nasi Sari Rassa','Bandung')$$,'n:1');
select tt.chk('Cek duplikat: nama beda tidak cocok', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$select 1 from public.find_similar_restaurants('Sate Maulana Yusuf','Bandung')$$,'n:0');
select tt.chk('Cek duplikat: dekat secara koordinat', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$select 1 from public.find_similar_restaurants('Warung Sari Rasa', null, -6.9148, 107.6099)$$,'n:1');
select tt.chk('Username unik tanpa beda huruf besar (case-insensitive)', null,'postgres',$$insert into public.profiles(id,username,display_name) select id,'usera','dup' from auth.users where email='d@x'$$,'error');
select tt.chk('Username harus huruf kecil/angka/_ 3-20', null,'postgres',$$insert into public.profiles(id,username,display_name) values (gen_random_uuid(),'Ab','x')$$,'error');
select tt.chk('Restoran OSM unik per osm_type+osm_id', null,'postgres',$$insert into public.restaurants(osm_type,osm_id,name,source) values ('node',1,'dup','osm')$$,'error');
select tt.chk('Rating di luar 1-5 ditolak', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.reviews(restaurant_id,user_id,rating) values ('22222222-2222-2222-2222-222222222222','a0000000-0000-0000-0000-00000000000a',6)$$,'error');
select tt.chk('Satu review per user per restoran', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.reviews(restaurant_id,user_id,rating) values ('11111111-1111-1111-1111-111111111111','a0000000-0000-0000-0000-00000000000a',3)$$,'error');
select tt.chk('Visibilitas diary invalid ditolak', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$insert into public.diary_entries(user_id,visibility) values ('a0000000-0000-0000-0000-00000000000a','semua')$$,'error');
select tt.chk('Default visibilitas diary = friends_only', null,'postgres',$$select 1 from information_schema.columns where table_name='diary_entries' and column_name='visibility' and column_default like '%friends_only%'$$,'n:1');

select ok, count(*) from tt.results group by ok order by ok;
select n, name, detail from tt.results where not ok order by n;
