-- BiteBox 0011: perbaikan keamanan + hapus Jakarta.
-- Aman dijalankan ulang. Jalankan di SQL Editor Supabase setelah 0001-0010.

-- ---------------------------------------------------------------------------
-- 1. Foto diary privat: path hanya sah bila folder pertamanya = pemilik diary.
--    Sebelumnya orang bisa mencantumkan path foto milik orang lain di diary-nya
--    sendiri, lalu membukanya lewat aturan baca.
-- ---------------------------------------------------------------------------
drop policy if exists storage_read_diary on storage.objects;
create policy storage_read_diary on storage.objects for select to authenticated
  using (
    bucket_id = 'diary-photos' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.diary_entries d
        where d.user_id::text = (storage.foldername(objects.name))[1]
          and objects.name = any (d.images)
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 2. Referensi gambar: hanya URL https, atau path di folder milik sendiri.
--    Menolak path folder orang lain dan skema berbahaya (javascript:, data:, http:).
-- ---------------------------------------------------------------------------
create or replace function public.guard_image_refs()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare p text; refs text[] := '{}'; uid text := auth.uid()::text;
begin
  if uid is null then return new; end if;               -- service role / impor
  if tg_table_name = 'diary_entries' then refs := coalesce(new.images, '{}');
  elsif new.image_path is not null then refs := array[new.image_path];
  end if;
  foreach p in array refs loop
    if p !~* '^https://' and p not like uid || '/%' then
      raise exception 'invalid_image_reference' using errcode = '22023';
    end if;
  end loop;
  return new;
end $$;

drop trigger if exists guard_diary_images on public.diary_entries;
create trigger guard_diary_images before insert or update on public.diary_entries
  for each row execute function public.guard_image_refs();
drop trigger if exists guard_review_images on public.reviews;
create trigger guard_review_images before insert or update on public.reviews
  for each row execute function public.guard_image_refs();

-- ---------------------------------------------------------------------------
-- 3. Batas laju per pengguna (anti spam). Service role tidak dibatasi.
-- ---------------------------------------------------------------------------
create or replace function public.limit_hourly_inserts()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare maxn int := tg_argv[0]::int; col text := tg_argv[1]; n int;
begin
  if auth.uid() is null then return new; end if;
  execute format('select count(*) from %I.%I where %I = $1 and %I > now() - interval ''1 hour''',
                 tg_table_schema, tg_table_name, col,
                 'created_at')
    into n using auth.uid();
  if n >= maxn then raise exception 'rate_limited' using errcode = 'P0001'; end if;
  return new;
end $$;

drop trigger if exists rl_reviews on public.reviews;
create trigger rl_reviews before insert on public.reviews
  for each row execute function public.limit_hourly_inserts(30, 'user_id');
drop trigger if exists rl_diary on public.diary_entries;
create trigger rl_diary before insert on public.diary_entries
  for each row execute function public.limit_hourly_inserts(30, 'user_id');
drop trigger if exists rl_replies on public.replies;
create trigger rl_replies before insert on public.replies
  for each row execute function public.limit_hourly_inserts(60, 'user_id');
drop trigger if exists rl_follows on public.follows;
create trigger rl_follows before insert on public.follows
  for each row execute function public.limit_hourly_inserts(200, 'follower_id');
drop trigger if exists rl_plans on public.group_plans;
create trigger rl_plans before insert on public.group_plans
  for each row execute function public.limit_hourly_inserts(10, 'creator_id');

-- ---------------------------------------------------------------------------
-- 4. Katup pengaman pendaftaran: maksimal 100 profil baru per jam (seluruh sistem).
--    Menahan banjir akun spam walau endpoint pendaftaran dilewati. Ubah angkanya sesuai kebutuhan.
-- ---------------------------------------------------------------------------
create or replace function public.limit_signup_burst()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if (select count(*) from public.profiles where created_at > now() - interval '1 hour') >= 100 then
    raise exception 'signup_rate_limited' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists limit_signup_burst on public.profiles;
create trigger limit_signup_burst before insert on public.profiles
  for each row execute function public.limit_signup_burst();

-- ---------------------------------------------------------------------------
-- 5. Hapus Jakarta. Bila sudah ada restoran yang merujuk, area hanya dinonaktifkan.
-- ---------------------------------------------------------------------------
delete from public.import_areas a
 where a.slug = 'jakarta'
   and not exists (select 1 from public.restaurants r where r.import_area_id = a.id);
update public.import_areas set is_active = false where slug = 'jakarta';
