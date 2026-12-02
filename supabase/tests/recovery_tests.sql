-- Uji 0012 (jalankan setelah rls_tests.sql di database uji yang sama).
truncate tt.results;
create or replace function tt.as_user(p_uid uuid, p_role text) returns void language plpgsql as $$
begin execute format('set local role %I', p_role); perform set_config('request.jwt.claim.sub', coalesce(p_uid::text,''), true); end $$;

-- Kolom/ constraint baru
insert into public.restaurants (id, osm_type, osm_id, name, source, import_area_id) values ('33333333-3333-3333-3333-333333333333','node',3,'Kedai Uji Foto','osm',1);
select tt.chk('Review: 6 foto ditolak', 'a0000000-0000-0000-0000-00000000000a','authenticated',
 $$insert into public.reviews(restaurant_id,user_id,rating,image_paths) values ('33333333-3333-3333-3333-333333333333','a0000000-0000-0000-0000-00000000000a',4, array['https://x/1.jpg','https://x/2.jpg','https://x/3.jpg','https://x/4.jpg','https://x/5.jpg','https://x/6.jpg'])$$,'error');
select tt.chk('Review: 5 foto (https + folder sendiri) diterima', 'a0000000-0000-0000-0000-00000000000a','authenticated',
 $$insert into public.reviews(restaurant_id,user_id,rating,image_paths) values ('33333333-3333-3333-3333-333333333333','a0000000-0000-0000-0000-00000000000a',4, array['https://x/1.jpg','a0000000-0000-0000-0000-00000000000a/2.jpg','https://x/3.jpg','https://x/4.jpg','https://x/5.jpg'])$$,'n:1');
select tt.chk('Review: image_paths folder orang lain ditolak', 'b0000000-0000-0000-0000-00000000000b','authenticated',
 $$insert into public.reviews(restaurant_id,user_id,rating,image_paths) values ('22222222-2222-2222-2222-222222222222','b0000000-0000-0000-0000-00000000000b',4, array['a0000000-0000-0000-0000-00000000000a/2.jpg'])$$,'error');
select tt.chk('Review: image_paths javascript: ditolak', 'b0000000-0000-0000-0000-00000000000b','authenticated',
 $$insert into public.reviews(restaurant_id,user_id,rating,image_paths) values ('22222222-2222-2222-2222-222222222222','b0000000-0000-0000-0000-00000000000b',4, array['javascript:alert(1)'])$$,'error');
select tt.chk('Cover: path folder sendiri diterima', 'b0000000-0000-0000-0000-00000000000b','authenticated',
 $$update public.profiles set cover='b0000000-0000-0000-0000-00000000000b/cover.jpg' where id='b0000000-0000-0000-0000-00000000000b'$$,'n:1');
select tt.chk('Cover: folder orang lain ditolak', 'b0000000-0000-0000-0000-00000000000b','authenticated',
 $$update public.profiles set cover='a0000000-0000-0000-0000-00000000000a/cover.jpg' where id='b0000000-0000-0000-0000-00000000000b'$$,'error');
select tt.chk('Avatar: folder orang lain ditolak', 'b0000000-0000-0000-0000-00000000000b','authenticated',
 $$update public.profiles set avatar='a0000000-0000-0000-0000-00000000000a/x.jpg' where id='b0000000-0000-0000-0000-00000000000b'$$,'error');
select tt.chk('Cover: user lain tidak bisa mengubah profil A', 'c0000000-0000-0000-0000-00000000000c','authenticated',
 $$update public.profiles set cover='https://x/y.jpg' where id='a0000000-0000-0000-0000-00000000000a'$$,'n:0');

-- Kode pemulihan
select tt.chk('Anon tidak bisa membuat kode pemulihan', null,'anon',$$select public.generate_recovery_code()$$,'error');
select tt.chk('Klien tidak bisa membaca tabel account_recovery', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$select 1 from public.account_recovery$$,'error');
select tt.chk('Anon tidak bisa membaca account_recovery', null,'anon',$$select 1 from public.account_recovery$$,'error');
select tt.chk('A boleh membuat kode', 'a0000000-0000-0000-0000-00000000000a','authenticated',$$select public.generate_recovery_code()$$,'n:1');

create temp table tt_code(code text);
grant all on tt_code to authenticated;
do $$ begin
  set local role authenticated;
  perform set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-00000000000a',true);
  insert into tt_code select public.generate_recovery_code();
  reset role;
end $$;

do $$
declare code text; ok boolean; n int; h_before text; h_after text; pw_old text;
        uid constant uuid := 'a0000000-0000-0000-0000-00000000000a';
        function_ok boolean;
begin
  select tt_code.code into code from tt_code;
  insert into tt.results(name, ok, detail) values ('Format kode XXXXX-XXXXX-... (35 karakter)', code ~ '^([0-9A-F]{5}-){5}[0-9A-F]{5}$', code);
  update auth.users set encrypted_password = extensions.crypt('PasswordLama1', extensions.gen_salt('bf')) where id = uid;
  insert into auth.sessions(user_id) values (uid), (uid);

  set local role anon; perform set_config('request.jwt.claim.sub','',true);
  -- password pendek
  begin perform public.reset_password_with_code('usera', code, 'pendek'); ok := false; exception when others then ok := true; end;
  reset role; insert into tt.results values (default,'Reset: password <8 karakter ditolak', ok, '');
  set local role anon;
  select public.reset_password_with_code('tidakada', code, 'PasswordBaru1') into ok;
  reset role; insert into tt.results values (default,'Reset: username tak dikenal -> false (tanpa bocor)', ok = false, '');
  set local role anon;
  select public.reset_password_with_code('usera', 'SALAH', 'PasswordBaru1') into ok;
  reset role; insert into tt.results values (default,'Reset: kode salah -> false', ok = false, '');
  select encrypted_password into pw_old from auth.users where id = uid;
  insert into tt.results values (default,'Reset: password tidak berubah setelah salah', extensions.crypt('PasswordLama1', pw_old) = pw_old, '');
  -- kunci setelah 5 salah
  set local role anon;
  for i in 1..4 loop perform public.reset_password_with_code('usera', 'SALAH'||i, 'PasswordBaru1'); end loop;
  reset role;
  select (locked_until > now()) into ok from public.account_recovery where user_id = uid;
  insert into tt.results values (default,'Reset: terkunci 15 menit setelah 5 kali salah', coalesce(ok,false), '');
  set local role anon;
  select public.reset_password_with_code('usera', code, 'PasswordBaru1') into ok;
  reset role; insert into tt.results values (default,'Reset: kode benar saat terkunci tetap ditolak', ok = false, '');
  update public.account_recovery set locked_until = null, failed_attempts = 0 where user_id = uid;
  -- berhasil
  set local role anon;
  select public.reset_password_with_code(' UserA ', lower(code), 'PasswordBaru1') into ok;
  reset role; insert into tt.results values (default,'Reset: kode benar (huruf kecil, spasi di username) berhasil', ok, '');
  select encrypted_password into h_after from auth.users where id = uid;
  insert into tt.results values (default,'Reset: password baru valid & lama tidak berlaku', extensions.crypt('PasswordBaru1', h_after) = h_after and extensions.crypt('PasswordLama1', h_after) <> h_after, '');
  select count(*) into n from auth.sessions where user_id = uid;
  insert into tt.results values (default,'Reset: semua sesi lama dicabut', n = 0, 'sesi tersisa '||n);
  set local role anon;
  select public.reset_password_with_code('usera', code, 'PasswordBaru2') into ok;
  reset role; insert into tt.results values (default,'Reset: kode sekali pakai', ok = false, '');
end $$;

select ok, count(*) from tt.results group by ok order by ok;
select n, name, detail from tt.results where not ok order by n;
