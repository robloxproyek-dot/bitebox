# Database BiteBox (Fase 1)

Jalankan berurutan di Supabase → SQL Editor:
1. `migrations/0001_core_tables.sql`
2. `migrations/0002_functions_triggers.sql`
3. `migrations/0003_rls.sql`
4. `migrations/0004_views_realtime_storage.sql`
5. `migrations/0005_seed_import_areas.sql`

Jangan jalankan `tests/shim_supabase.sql` di Supabase; itu hanya tiruan untuk uji lokal.

## Hasil uji
Diuji di PostgreSQL 16 dengan tiruan skema Supabase: 78 tes RLS dan constraint lolos (`tests/rls_tests.sql`). Belum diuji di Supabase sungguhan. Itu dilakukan saat Fase 5 bersama tes akses dari browser.

## Keputusan yang perlu dicek
- **Jatinangor** memakai `around_node` dengan radius 6 km dari node 11980423068. Node bukan batas wilayah, jadi ini perkiraan. Ubah `radius_m` kalau kurang pas.
- **Kota Bandung** (relation 13290062) dihitung 1.772 tempat dari query di Overpass. Nama dan admin_level-nya belum saya verifikasi langsung.
- Batas tambah restoran user: 5 per 24 jam.
- Foto restoran/review/avatar: bucket publik. Foto diary: privat, dibaca lewat aturan visibilitas.

## Edge Function
`functions/import-osm/` (index.ts dan mapping.ts). Ganti `GANTI_EMAIL_KAMU` di `User-Agent` dengan kontak asli sebelum deploy. Belum diuji karena jaringan sesi ini dimatikan.
