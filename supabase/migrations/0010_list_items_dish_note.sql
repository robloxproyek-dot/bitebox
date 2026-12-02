-- OPSIONAL (BiteBox web): simpan nama menu dan catatan di "Want to eat".
-- Tanpa migrasi ini, daftar tersimpan hanya menyimpan restoran (tanpa menu/catatan).
-- Jalankan di SQL Editor Supabase milikmu bila mau menu + catatan ikut tersimpan.
alter table public.list_items add column if not exists dish text;
alter table public.list_items add column if not exists note text;
