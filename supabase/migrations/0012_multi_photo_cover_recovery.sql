-- BiteBox 0012: review multi-foto, cover profil, kode pemulihan (reset password).
-- Aman dijalankan ulang. Jalankan di SQL Editor Supabase setelah 0011.

-- ---------------------------------------------------------------------------
-- 1. Review boleh sampai 5 foto. image_path lama tetap ada (foto pertama) agar kompatibel.
-- ---------------------------------------------------------------------------
alter table public.reviews add column if not exists image_paths text[] not null default '{}';
update public.reviews set image_paths = array[image_path]
 where image_path is not null and image_paths = '{}';
do $$ begin
  alter table public.reviews add constraint reviews_image_paths_max check (cardinality(image_paths) <= 5);
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- 2. Cover profil (path di bucket avatars: {user_id}/..., atau URL https)
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists cover text;

-- Referensi gambar: hanya https atau folder sendiri (diperluas ke image_paths, avatar, cover)
create or replace function public.guard_image_refs()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare
  p text; refs text[] := '{}'; uid text := auth.uid()::text; r jsonb := to_jsonb(new);
begin
  if uid is null then return new; end if;               -- service role / impor / pendaftaran
  if r ? 'images'      then refs := refs || array(select jsonb_array_elements_text(coalesce(r->'images', '[]'::jsonb))); end if;
  if r ? 'image_paths' then refs := refs || array(select jsonb_array_elements_text(coalesce(r->'image_paths', '[]'::jsonb))); end if;
  if r ? 'image_path' and r->>'image_path' is not null then refs := refs || (r->>'image_path'); end if;
  if tg_table_name = 'profiles' then
    if r->>'avatar' is not null then refs := refs || (r->>'avatar'); end if;
    if r->>'cover'  is not null then refs := refs || (r->>'cover');  end if;
  end if;
  foreach p in array refs loop
    if p !~* '^https://' and p not like uid || '/%' then
      raise exception 'invalid_image_reference' using errcode = '22023';
    end if;
  end loop;
  return new;
end $$;

drop trigger if exists guard_profile_images on public.profiles;
create trigger guard_profile_images before update on public.profiles
  for each row execute function public.guard_image_refs();

-- ---------------------------------------------------------------------------
-- 3. Kode pemulihan: login memakai username (email teknis), jadi reset lewat email tidak mungkin.
--    Pengguna menyimpan kode sekali tampil; lupa password = username + kode + password baru.
--    Kode di-hash (bcrypt), 120 bit, terkunci 15 menit setelah 5 kali salah, sekali pakai.
-- ---------------------------------------------------------------------------
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.account_recovery (
  user_id          uuid primary key references auth.users (id) on delete cascade,
  code_hash        text not null,
  failed_attempts  int  not null default 0,
  locked_until     timestamptz,
  created_at       timestamptz not null default now()
);
alter table public.account_recovery enable row level security;       -- tanpa policy: tak terbaca klien
revoke all on public.account_recovery from anon, authenticated;

create or replace function public.generate_recovery_code()
returns text language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare uid uuid := auth.uid(); raw text;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  raw := upper(encode(gen_random_bytes(15), 'hex'));            -- 30 hex = 120 bit
  insert into public.account_recovery (user_id, code_hash)
    values (uid, crypt(raw, gen_salt('bf', 8)))
  on conflict (user_id) do update
    set code_hash = excluded.code_hash, failed_attempts = 0, locked_until = null, created_at = now();
  return regexp_replace(raw, '(.{5})(?=.)', '\1-', 'g');         -- XXXXX-XXXXX-...
end $$;

create or replace function public.has_recovery_code()
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.account_recovery where user_id = auth.uid())
$$;

create or replace function public.reset_password_with_code(p_username text, p_code text, p_new_password text)
returns boolean language plpgsql security definer set search_path = public, extensions, auth, pg_temp as $$
declare uid uuid; rec public.account_recovery; norm text;
begin
  if p_new_password is null or char_length(p_new_password) not between 8 and 72 then
    raise exception 'invalid_password' using errcode = '22023';
  end if;
  norm := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Fa-f]', '', 'g'));
  select id into uid from public.profiles where lower(username) = lower(trim(coalesce(p_username, '')));
  select * into rec from public.account_recovery where user_id = uid for update;
  if uid is null or rec.user_id is null then
    perform crypt('dummy', gen_salt('bf', 8));                   -- samakan waktu respons
    return false;
  end if;
  if rec.locked_until is not null and rec.locked_until > now() then return false; end if;
  if char_length(norm) = 30 and crypt(norm, rec.code_hash) = rec.code_hash then
    update auth.users
       set encrypted_password = crypt(p_new_password, gen_salt('bf', 10)), updated_at = now()
     where id = uid;
    delete from auth.sessions where user_id = uid;               -- keluarkan semua perangkat
    delete from public.account_recovery where user_id = uid;     -- kode sekali pakai
    return true;
  end if;
  update public.account_recovery
     set failed_attempts = case when failed_attempts + 1 >= 5 then 0 else failed_attempts + 1 end,
         locked_until   = case when failed_attempts + 1 >= 5 then now() + interval '15 minutes' else locked_until end
   where user_id = uid;
  return false;
end $$;

revoke all on function public.generate_recovery_code() from public, anon;
revoke all on function public.has_recovery_code() from public, anon;
revoke all on function public.reset_password_with_code(text, text, text) from public;
grant execute on function public.generate_recovery_code() to authenticated;
grant execute on function public.has_recovery_code() to authenticated;
grant execute on function public.reset_password_with_code(text, text, text) to anon, authenticated;
