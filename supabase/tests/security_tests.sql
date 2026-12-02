-- Uji keamanan 0011. Jalankan SETELAH rls_tests.sql (memakai data uji yang sama) di database uji.
truncate tt.results;
-- A = a000..0a (korban), B = teman A, C = hanya diikuti A, D = asing/penyerang
insert into storage.objects (bucket_id, name) values
 ('diary-photos','a0000000-0000-0000-0000-00000000000a/secret.jpg');

-- Serangan lama: D memasukkan path foto A ke diary D lalu membukanya.
select tt.chk('SERANGAN: D tidak bisa memasang path foto A di diary-nya', 'd0000000-0000-0000-0000-00000000000d','authenticated',
 $$insert into public.diary_entries(user_id,images) values ('d0000000-0000-0000-0000-00000000000d', array['a0000000-0000-0000-0000-00000000000a/secret.jpg'])$$,'error');
-- Andai pagar di atas lolos (disisipkan lewat superuser), aturan baca storage tetap menolak.
insert into public.diary_entries(id,user_id,images,visibility) values
 ('d1111111-0000-0000-0000-000000000001','d0000000-0000-0000-0000-00000000000d', array['a0000000-0000-0000-0000-00000000000a/secret.jpg'],'public');
select tt.chk('SERANGAN (lapis 2): D tidak bisa membuka foto A walau path ada di diary D', 'd0000000-0000-0000-0000-00000000000d','authenticated',
 $$select 1 from storage.objects where bucket_id='diary-photos' and name='a0000000-0000-0000-0000-00000000000a/secret.jpg'$$,'n:0');
delete from public.diary_entries where id='d1111111-0000-0000-0000-000000000001';

-- Akses sah tetap jalan
insert into public.diary_entries(id,user_id,images,visibility) values
 ('d2222222-0000-0000-0000-000000000001','a0000000-0000-0000-0000-00000000000a', array['a0000000-0000-0000-0000-00000000000a/secret.jpg'],'friends_only');
select tt.chk('A membuka foto sendiri', 'a0000000-0000-0000-0000-00000000000a','authenticated',
 $$select 1 from storage.objects where name='a0000000-0000-0000-0000-00000000000a/secret.jpg'$$,'n:1');
select tt.chk('B (teman) membuka foto diary friends_only A', 'b0000000-0000-0000-0000-00000000000b','authenticated',
 $$select 1 from storage.objects where name='a0000000-0000-0000-0000-00000000000a/secret.jpg'$$,'n:1');
select tt.chk('C (bukan teman) tidak bisa membuka foto diary friends_only A', 'c0000000-0000-0000-0000-00000000000c','authenticated',
 $$select 1 from storage.objects where name='a0000000-0000-0000-0000-00000000000a/secret.jpg'$$,'n:0');
update public.diary_entries set visibility='private' where id='d2222222-0000-0000-0000-000000000001';
select tt.chk('B tidak bisa membuka foto diary private A', 'b0000000-0000-0000-0000-00000000000b','authenticated',
 $$select 1 from storage.objects where name='a0000000-0000-0000-0000-00000000000a/secret.jpg'$$,'n:0');

-- Referensi gambar
select tt.chk('Review: image_path javascript: ditolak', 'a0000000-0000-0000-0000-00000000000a','authenticated',
 $$insert into public.reviews(restaurant_id,user_id,rating,image_path) values ('22222222-2222-2222-2222-222222222222','a0000000-0000-0000-0000-00000000000a',4,'javascript:alert(1)')$$,'error');
select tt.chk('Review: image_path http (tanpa s) ditolak', 'a0000000-0000-0000-0000-00000000000a','authenticated',
 $$insert into public.reviews(restaurant_id,user_id,rating,image_path) values ('22222222-2222-2222-2222-222222222222','a0000000-0000-0000-0000-00000000000a',4,'http://x.test/a.jpg')$$,'error');
select tt.chk('Review: path folder orang lain ditolak', 'a0000000-0000-0000-0000-00000000000a','authenticated',
 $$insert into public.reviews(restaurant_id,user_id,rating,image_path) values ('22222222-2222-2222-2222-222222222222','a0000000-0000-0000-0000-00000000000a',4,'b0000000-0000-0000-0000-00000000000b/x.jpg')$$,'error');
select tt.chk('Review: URL https diterima', 'a0000000-0000-0000-0000-00000000000a','authenticated',
 $$insert into public.reviews(restaurant_id,user_id,rating,image_path) values ('22222222-2222-2222-2222-222222222222','a0000000-0000-0000-0000-00000000000a',4,'https://images.unsplash.com/x.jpg')$$,'n:1');
select tt.chk('Diary: path folder sendiri diterima', 'a0000000-0000-0000-0000-00000000000a','authenticated',
 $$insert into public.diary_entries(user_id,images) values ('a0000000-0000-0000-0000-00000000000a', array['a0000000-0000-0000-0000-00000000000a/ok.jpg','https://x.test/y.jpg'])$$,'n:1');

-- Batas laju balasan: 60/jam. D sudah 60, balasan ke-61 ditolak; C masih boleh.
insert into public.diary_entries(id,user_id,visibility) values ('d3333333-0000-0000-0000-000000000001','a0000000-0000-0000-0000-00000000000a','public');
insert into public.replies(user_id,diary_id,text)
 select 'd0000000-0000-0000-0000-00000000000d','d3333333-0000-0000-0000-000000000001','r'||g from generate_series(1,60) g;
select tt.chk('Rate limit: balasan ke-61 dalam sejam ditolak', 'd0000000-0000-0000-0000-00000000000d','authenticated',
 $$insert into public.replies(user_id,diary_id,text) values ('d0000000-0000-0000-0000-00000000000d','d3333333-0000-0000-0000-000000000001','spam')$$,'error');
select tt.chk('Rate limit: pengguna lain tidak terdampak', 'c0000000-0000-0000-0000-00000000000c','authenticated',
 $$insert into public.replies(user_id,diary_id,text) values ('c0000000-0000-0000-0000-00000000000c','d3333333-0000-0000-0000-000000000001','ok')$$,'n:1');

-- Jakarta tidak ada lagi
select tt.chk('Area impor Jakarta tidak ada/aktif', null,'postgres',$$select 1 from public.import_areas where slug='jakarta' and is_active$$,'n:0');

-- Katup pendaftaran: 100 profil/jam
insert into auth.users(id,email) select gen_random_uuid(), 'bulk'||g||'@x' from generate_series(1,200) g;
do $$ declare r record; n int := 0; begin
  for r in select id, email from auth.users where email like 'bulk%' loop
    begin
      insert into public.profiles(id,username,display_name) values (r.id, 'bulk'||n, 'b'); n := n + 1;
    exception when others then exit; end;
  end loop;
  insert into tt.results(name, ok, detail) values ('Katup pendaftaran berhenti tepat di batas', n between 90 and 100, 'profil baru berhasil dibuat: ' || n);
end $$;

select ok, count(*) from tt.results group by ok order by ok;
select n, name, detail from tt.results where not ok order by n;
